import { Router } from 'express';
import { PostController } from '../controllers/post.controller';
import { authMiddleware } from '../middleware/auth';
import { validateRequest } from '../middleware/validateRequest';
import { createPostSchema, updatePostSchema } from '../utils/validation';
import { upload } from '../middleware/upload';

export const postRouter = Router();
const postController = new PostController();

// 公开路由
postRouter.get('/', postController.getPosts);
postRouter.get('/trending', postController.getTrendingPosts);
postRouter.get('/search', postController.searchPosts);
postRouter.get('/:postId', postController.getPost);

// 需要认证的路由
postRouter.use(authMiddleware);

postRouter.post(
  '/', 
  upload.array('images', 5),
  validateRequest(createPostSchema), 
  postController.createPost
);

postRouter.put(
  '/:postId',
  upload.array('images', 5),
  validateRequest(updatePostSchema),
  postController.updatePost
);

postRouter.delete('/:postId', postController.deletePost);
postRouter.post('/:postId/collect', postController.collectPost);
postRouter.delete('/:postId/collect', postController.uncollectPost);
postRouter.get('/user/:userId', postController.getUserPosts);
postRouter.get('/collections/mine', postController.getMyCollections);