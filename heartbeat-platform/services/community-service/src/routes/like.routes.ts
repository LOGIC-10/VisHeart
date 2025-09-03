import { Router } from 'express';
import { LikeController } from '../controllers/like.controller';
import { authMiddleware } from '../middleware/auth';

export const likeRouter = Router();
const likeController = new LikeController();

// 所有路由都需要认证
likeRouter.use(authMiddleware);

likeRouter.post('/post/:postId', likeController.likePost);
likeRouter.delete('/post/:postId', likeController.unlikePost);
likeRouter.post('/comment/:commentId', likeController.likeComment);
likeRouter.delete('/comment/:commentId', likeController.unlikeComment);
likeRouter.get('/status', likeController.getLikeStatus);