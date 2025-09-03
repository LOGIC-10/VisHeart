import { Request, Response } from 'express';
import { Comment } from '../models/Comment';
import { Post } from '../models/Post';
import { Like } from '../models/Like';
import { logger } from '../utils/logger';
import { getUserInfo } from '../services/user.service';

export class CommentController {
  async createComment(req: Request, res: Response) {
    try {
      const userId = req['userId'];
      const userEmail = req['userEmail'];
      const { postId, content, parentId } = req.body;

      // 验证帖子是否存在
      const post = await Post.findById(postId);
      if (!post || !post.isPublished) {
        return res.status(404).json({ error: 'Post not found' });
      }

      // 如果是回复，验证父评论是否存在
      if (parentId) {
        const parentComment = await Comment.findById(parentId);
        if (!parentComment || parentComment.postId !== postId) {
          return res.status(404).json({ error: 'Parent comment not found' });
        }
      }

      // 获取用户信息
      const userInfo = await getUserInfo(userId);

      const comment = new Comment({
        postId,
        userId,
        userEmail,
        username: userInfo.username || userEmail.split('@')[0],
        userAvatar: userInfo.avatar,
        content,
        parentId
      });

      await comment.save();

      // 更新帖子评论数
      post.comments += 1;
      await post.save();

      logger.info(`New comment created by user ${userId} on post ${postId}`);

      res.status(201).json(comment);
    } catch (error) {
      logger.error('Create comment error:', error);
      res.status(500).json({ error: 'Failed to create comment' });
    }
  }

  async getPostComments(req: Request, res: Response) {
    try {
      const { postId } = req.params;
      const { page = 1, limit = 20, sort = 'latest' } = req.query;
      const skip = (Number(page) - 1) * Number(limit);

      // 先获取一级评论
      const query = { postId, parentId: null, isDeleted: false };
      const sortOption = sort === 'popular' ? { likes: -1 } : { createdAt: -1 };

      const comments = await Comment.find(query)
        .sort(sortOption)
        .skip(skip)
        .limit(Number(limit))
        .lean();

      // 获取每个一级评论的回复（最多显示3条）
      const commentsWithReplies = await Promise.all(
        comments.map(async (comment) => {
          const replies = await Comment.find({
            parentId: comment._id.toString(),
            isDeleted: false
          })
            .sort({ createdAt: -1 })
            .limit(3)
            .lean();

          const replyCount = await Comment.countDocuments({
            parentId: comment._id.toString(),
            isDeleted: false
          });

          return {
            ...comment,
            replies,
            replyCount
          };
        })
      );

      const total = await Comment.countDocuments(query);

      // 如果用户已登录，获取点赞状态
      const userId = req.headers['x-user-id'] as string;
      if (userId) {
        const commentIds = comments.map(c => c._id.toString());
        const replyIds = commentsWithReplies.flatMap(c => 
          c.replies.map((r: any) => r._id.toString())
        );
        const allIds = [...commentIds, ...replyIds];

        const likes = await Like.find({
          userId,
          targetId: { $in: allIds },
          targetType: 'comment'
        });

        const likedComments = new Set(likes.map(l => l.targetId));

        commentsWithReplies.forEach((comment: any) => {
          comment.isLiked = likedComments.has(comment._id.toString());
          comment.replies.forEach((reply: any) => {
            reply.isLiked = likedComments.has(reply._id.toString());
          });
        });
      }

      res.json({
        comments: commentsWithReplies,
        pagination: {
          total,
          page: Number(page),
          limit: Number(limit),
          pages: Math.ceil(total / Number(limit))
        }
      });
    } catch (error) {
      logger.error('Get comments error:', error);
      res.status(500).json({ error: 'Failed to get comments' });
    }
  }

  async deleteComment(req: Request, res: Response) {
    try {
      const userId = req['userId'];
      const { commentId } = req.params;

      const comment = await Comment.findOne({ _id: commentId, userId });
      if (!comment) {
        return res.status(404).json({ error: 'Comment not found' });
      }

      // 软删除
      comment.isDeleted = true;
      comment.content = '[该评论已被删除]';
      await comment.save();

      // 更新帖子评论数
      const post = await Post.findById(comment.postId);
      if (post) {
        post.comments = Math.max(0, post.comments - 1);
        await post.save();
      }

      // 删除相关点赞
      await Like.deleteMany({ targetId: commentId, targetType: 'comment' });

      res.json({ message: 'Comment deleted successfully' });
    } catch (error) {
      logger.error('Delete comment error:', error);
      res.status(500).json({ error: 'Failed to delete comment' });
    }
  }
}