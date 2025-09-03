import { Request, Response } from 'express';
import { Post } from '../models/Post';
import { Collection } from '../models/Collection';
import { Like } from '../models/Like';
import { redis } from '../index';
import { logger } from '../utils/logger';
import { getUserInfo } from '../services/user.service';

export class PostController {
  async createPost(req: Request, res: Response) {
    try {
      const userId = req['userId'];
      const userEmail = req['userEmail'];
      const { title, content, tags, category } = req.body;
      const images = req.files ? (req.files as Express.Multer.File[]).map(f => f.path) : [];

      // 获取用户信息
      const userInfo = await getUserInfo(userId);

      const post = new Post({
        userId,
        userEmail,
        username: userInfo.username || userEmail.split('@')[0],
        userAvatar: userInfo.avatar,
        title,
        content,
        images,
        tags,
        category
      });

      await post.save();
      
      logger.info(`New post created by user ${userId}`);

      res.status(201).json(post);
    } catch (error) {
      logger.error('Create post error:', error);
      res.status(500).json({ error: 'Failed to create post' });
    }
  }

  async getPosts(req: Request, res: Response) {
    try {
      const { page = 1, limit = 20, category, tag, sort = 'latest' } = req.query;
      const skip = (Number(page) - 1) * Number(limit);

      const query: any = { isPublished: true };
      if (category) query.category = category;
      if (tag) query.tags = tag;

      let sortOption: any = {};
      switch (sort) {
        case 'popular':
          sortOption = { likes: -1 };
          break;
        case 'views':
          sortOption = { views: -1 };
          break;
        default:
          sortOption = { createdAt: -1 };
      }

      const posts = await Post.find(query)
        .sort(sortOption)
        .skip(skip)
        .limit(Number(limit))
        .select('-__v');

      const total = await Post.countDocuments(query);

      // 如果用户已登录，获取点赞和收藏状态
      const userId = req.headers['x-user-id'] as string;
      if (userId) {
        const postIds = posts.map(p => p._id.toString());
        const likes = await Like.find({
          userId,
          targetId: { $in: postIds },
          targetType: 'post'
        });
        const collections = await Collection.find({
          userId,
          postId: { $in: postIds }
        });

        const likedPosts = new Set(likes.map(l => l.targetId));
        const collectedPosts = new Set(collections.map(c => c.postId));

        posts.forEach((post: any) => {
          post._doc.isLiked = likedPosts.has(post._id.toString());
          post._doc.isCollected = collectedPosts.has(post._id.toString());
        });
      }

      res.json({
        posts,
        pagination: {
          total,
          page: Number(page),
          limit: Number(limit),
          pages: Math.ceil(total / Number(limit))
        }
      });
    } catch (error) {
      logger.error('Get posts error:', error);
      res.status(500).json({ error: 'Failed to get posts' });
    }
  }

  async getPost(req: Request, res: Response) {
    try {
      const { postId } = req.params;
      
      const post = await Post.findById(postId);
      if (!post) {
        return res.status(404).json({ error: 'Post not found' });
      }

      // 增加浏览量
      post.views += 1;
      await post.save();

      // 缓存浏览量到Redis
      await redis.incr(`post:views:${postId}`);

      // 获取用户的点赞和收藏状态
      const userId = req.headers['x-user-id'] as string;
      if (userId) {
        const [like, collection] = await Promise.all([
          Like.findOne({ userId, targetId: postId, targetType: 'post' }),
          Collection.findOne({ userId, postId })
        ]);

        (post as any)._doc.isLiked = !!like;
        (post as any)._doc.isCollected = !!collection;
      }

      res.json(post);
    } catch (error) {
      logger.error('Get post error:', error);
      res.status(500).json({ error: 'Failed to get post' });
    }
  }

  async updatePost(req: Request, res: Response) {
    try {
      const userId = req['userId'];
      const { postId } = req.params;
      const { title, content, tags, category } = req.body;
      const newImages = req.files ? (req.files as Express.Multer.File[]).map(f => f.path) : [];

      const post = await Post.findOne({ _id: postId, userId });
      if (!post) {
        return res.status(404).json({ error: 'Post not found' });
      }

      post.title = title || post.title;
      post.content = content || post.content;
      post.tags = tags || post.tags;
      post.category = category || post.category;
      if (newImages.length > 0) {
        post.images = [...post.images, ...newImages];
      }

      await post.save();

      res.json(post);
    } catch (error) {
      logger.error('Update post error:', error);
      res.status(500).json({ error: 'Failed to update post' });
    }
  }

  async deletePost(req: Request, res: Response) {
    try {
      const userId = req['userId'];
      const { postId } = req.params;

      const post = await Post.findOne({ _id: postId, userId });
      if (!post) {
        return res.status(404).json({ error: 'Post not found' });
      }

      // 软删除
      post.isPublished = false;
      await post.save();

      // 删除相关的点赞和收藏记录
      await Promise.all([
        Like.deleteMany({ targetId: postId, targetType: 'post' }),
        Collection.deleteMany({ postId })
      ]);

      res.json({ message: 'Post deleted successfully' });
    } catch (error) {
      logger.error('Delete post error:', error);
      res.status(500).json({ error: 'Failed to delete post' });
    }
  }

  async getTrendingPosts(req: Request, res: Response) {
    try {
      const { limit = 10 } = req.query;
      
      // 获取最近7天的热门帖子
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const posts = await Post.find({
        isPublished: true,
        createdAt: { $gte: sevenDaysAgo }
      })
        .sort({ likes: -1, views: -1, comments: -1 })
        .limit(Number(limit))
        .select('title userId username likes views comments createdAt');

      res.json(posts);
    } catch (error) {
      logger.error('Get trending posts error:', error);
      res.status(500).json({ error: 'Failed to get trending posts' });
    }
  }

  async searchPosts(req: Request, res: Response) {
    try {
      const { q, page = 1, limit = 20 } = req.query;
      const skip = (Number(page) - 1) * Number(limit);

      if (!q) {
        return res.status(400).json({ error: 'Search query required' });
      }

      const posts = await Post.find({
        isPublished: true,
        $text: { $search: String(q) }
      })
        .sort({ score: { $meta: 'textScore' } })
        .skip(skip)
        .limit(Number(limit))
        .select('-__v');

      const total = await Post.countDocuments({
        isPublished: true,
        $text: { $search: String(q) }
      });

      res.json({
        posts,
        pagination: {
          total,
          page: Number(page),
          limit: Number(limit),
          pages: Math.ceil(total / Number(limit))
        }
      });
    } catch (error) {
      logger.error('Search posts error:', error);
      res.status(500).json({ error: 'Failed to search posts' });
    }
  }

  async collectPost(req: Request, res: Response) {
    try {
      const userId = req['userId'];
      const { postId } = req.params;

      const post = await Post.findById(postId);
      if (!post) {
        return res.status(404).json({ error: 'Post not found' });
      }

      const collection = new Collection({ userId, postId });
      await collection.save();

      res.json({ message: 'Post collected successfully' });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(400).json({ error: 'Post already collected' });
      }
      logger.error('Collect post error:', error);
      res.status(500).json({ error: 'Failed to collect post' });
    }
  }

  async uncollectPost(req: Request, res: Response) {
    try {
      const userId = req['userId'];
      const { postId } = req.params;

      await Collection.findOneAndDelete({ userId, postId });

      res.json({ message: 'Post uncollected successfully' });
    } catch (error) {
      logger.error('Uncollect post error:', error);
      res.status(500).json({ error: 'Failed to uncollect post' });
    }
  }

  async getUserPosts(req: Request, res: Response) {
    try {
      const { userId } = req.params;
      const { page = 1, limit = 20 } = req.query;
      const skip = (Number(page) - 1) * Number(limit);

      const posts = await Post.find({ userId, isPublished: true })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .select('-__v');

      const total = await Post.countDocuments({ userId, isPublished: true });

      res.json({
        posts,
        pagination: {
          total,
          page: Number(page),
          limit: Number(limit),
          pages: Math.ceil(total / Number(limit))
        }
      });
    } catch (error) {
      logger.error('Get user posts error:', error);
      res.status(500).json({ error: 'Failed to get user posts' });
    }
  }

  async getMyCollections(req: Request, res: Response) {
    try {
      const userId = req['userId'];
      const { page = 1, limit = 20 } = req.query;
      const skip = (Number(page) - 1) * Number(limit);

      const collections = await Collection.find({ userId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .populate({
          path: 'postId',
          model: Post,
          match: { isPublished: true }
        });

      const posts = collections
        .filter(c => c.postId)
        .map(c => c.postId);

      const total = await Collection.countDocuments({ userId });

      res.json({
        posts,
        pagination: {
          total,
          page: Number(page),
          limit: Number(limit),
          pages: Math.ceil(total / Number(limit))
        }
      });
    } catch (error) {
      logger.error('Get my collections error:', error);
      res.status(500).json({ error: 'Failed to get collections' });
    }
  }
}