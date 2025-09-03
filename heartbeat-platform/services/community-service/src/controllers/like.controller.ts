import { Request, Response } from 'express';
import { Like } from '../models/Like';
import { Post } from '../models/Post';
import { Comment } from '../models/Comment';
import { redis } from '../index';
import { logger } from '../utils/logger';

export class LikeController {
  async likePost(req: Request, res: Response) {
    try {
      const userId = req['userId'];
      const { postId } = req.params;

      const post = await Post.findById(postId);
      if (!post || !post.isPublished) {
        return res.status(404).json({ error: 'Post not found' });
      }

      const like = new Like({
        userId,
        targetId: postId,
        targetType: 'post'
      });

      await like.save();

      // 更新帖子点赞数
      post.likes += 1;
      await post.save();

      // 缓存点赞状态
      await redis.setEx(`like:post:${postId}:${userId}`, 86400, '1');

      logger.info(`User ${userId} liked post ${postId}`);

      res.json({ message: 'Post liked successfully', likes: post.likes });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(400).json({ error: 'Already liked' });
      }
      logger.error('Like post error:', error);
      res.status(500).json({ error: 'Failed to like post' });
    }
  }

  async unlikePost(req: Request, res: Response) {
    try {
      const userId = req['userId'];
      const { postId } = req.params;

      const like = await Like.findOneAndDelete({
        userId,
        targetId: postId,
        targetType: 'post'
      });

      if (!like) {
        return res.status(404).json({ error: 'Like not found' });
      }

      // 更新帖子点赞数
      const post = await Post.findById(postId);
      if (post) {
        post.likes = Math.max(0, post.likes - 1);
        await post.save();
      }

      // 删除缓存
      await redis.del(`like:post:${postId}:${userId}`);

      res.json({ message: 'Post unliked successfully', likes: post?.likes || 0 });
    } catch (error) {
      logger.error('Unlike post error:', error);
      res.status(500).json({ error: 'Failed to unlike post' });
    }
  }

  async likeComment(req: Request, res: Response) {
    try {
      const userId = req['userId'];
      const { commentId } = req.params;

      const comment = await Comment.findById(commentId);
      if (!comment || comment.isDeleted) {
        return res.status(404).json({ error: 'Comment not found' });
      }

      const like = new Like({
        userId,
        targetId: commentId,
        targetType: 'comment'
      });

      await like.save();

      // 更新评论点赞数
      comment.likes += 1;
      await comment.save();

      // 缓存点赞状态
      await redis.setEx(`like:comment:${commentId}:${userId}`, 86400, '1');

      res.json({ message: 'Comment liked successfully', likes: comment.likes });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(400).json({ error: 'Already liked' });
      }
      logger.error('Like comment error:', error);
      res.status(500).json({ error: 'Failed to like comment' });
    }
  }

  async unlikeComment(req: Request, res: Response) {
    try {
      const userId = req['userId'];
      const { commentId } = req.params;

      const like = await Like.findOneAndDelete({
        userId,
        targetId: commentId,
        targetType: 'comment'
      });

      if (!like) {
        return res.status(404).json({ error: 'Like not found' });
      }

      // 更新评论点赞数
      const comment = await Comment.findById(commentId);
      if (comment) {
        comment.likes = Math.max(0, comment.likes - 1);
        await comment.save();
      }

      // 删除缓存
      await redis.del(`like:comment:${commentId}:${userId}`);

      res.json({ message: 'Comment unliked successfully', likes: comment?.likes || 0 });
    } catch (error) {
      logger.error('Unlike comment error:', error);
      res.status(500).json({ error: 'Failed to unlike comment' });
    }
  }

  async getLikeStatus(req: Request, res: Response) {
    try {
      const userId = req['userId'];
      const { targetIds, targetType } = req.query;

      if (!targetIds || !targetType) {
        return res.status(400).json({ error: 'Missing required parameters' });
      }

      const ids = String(targetIds).split(',');
      
      // 先尝试从缓存获取
      const cacheKeys = ids.map(id => `like:${targetType}:${id}:${userId}`);
      const cachedResults = await redis.mGet(cacheKeys);
      
      const likedIds: string[] = [];
      const uncachedIds: string[] = [];

      cachedResults.forEach((result, index) => {
        if (result === '1') {
          likedIds.push(ids[index]);
        } else if (result === null) {
          uncachedIds.push(ids[index]);
        }
      });

      // 从数据库查询未缓存的
      if (uncachedIds.length > 0) {
        const likes = await Like.find({
          userId,
          targetId: { $in: uncachedIds },
          targetType: String(targetType)
        });

        likes.forEach(like => {
          likedIds.push(like.targetId);
          // 缓存结果
          redis.setEx(`like:${targetType}:${like.targetId}:${userId}`, 86400, '1');
        });

        // 缓存未点赞的
        uncachedIds.forEach(id => {
          if (!likedIds.includes(id)) {
            redis.setEx(`like:${targetType}:${id}:${userId}`, 86400, '0');
          }
        });
      }

      res.json({ likedIds });
    } catch (error) {
      logger.error('Get like status error:', error);
      res.status(500).json({ error: 'Failed to get like status' });
    }
  }
}