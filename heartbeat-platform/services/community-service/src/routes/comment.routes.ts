import { Router } from 'express';
import { CommentController } from '../controllers/comment.controller';
import { authMiddleware } from '../middleware/auth';
import { validateRequest } from '../middleware/validateRequest';
import { createCommentSchema } from '../utils/validation';

export const commentRouter = Router();
const commentController = new CommentController();

// 公开路由
commentRouter.get('/post/:postId', commentController.getPostComments);

// 需要认证的路由
commentRouter.use(authMiddleware);

commentRouter.post('/', validateRequest(createCommentSchema), commentController.createComment);
commentRouter.delete('/:commentId', commentController.deleteComment);