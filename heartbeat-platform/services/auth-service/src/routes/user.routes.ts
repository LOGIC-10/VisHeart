import { Router } from 'express';
import { UserController } from '../controllers/user.controller';
import { authMiddleware } from '../middleware/auth';
import { validateRequest } from '../middleware/validateRequest';
import { updateUserSchema } from '../utils/validation';

export const userRouter = Router();
const userController = new UserController();

userRouter.use(authMiddleware);

userRouter.get('/profile', userController.getProfile);
userRouter.put('/profile', validateRequest(updateUserSchema), userController.updateProfile);
userRouter.delete('/account', userController.deleteAccount);