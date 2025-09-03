import { Router } from 'express';
import { UploadController } from '../controllers/upload.controller';
import { authMiddleware } from '../middleware/auth';
import { upload } from '../middleware/upload';

export const uploadRouter = Router();
const uploadController = new UploadController();

// 所有上传路由都需要认证
uploadRouter.use(authMiddleware);

// 上传图片（用于帖子等）
uploadRouter.post(
  '/image',
  upload.single('image'),
  uploadController.uploadImage
);

// 批量上传图片
uploadRouter.post(
  '/images',
  upload.array('images', 10),
  uploadController.uploadImages
);

// 上传头像
uploadRouter.post(
  '/avatar',
  upload.single('avatar'),
  uploadController.uploadAvatar
);

// 上传音频文件
uploadRouter.post(
  '/audio',
  upload.single('audio'),
  uploadController.uploadAudio
);

// 获取上传进度（用于大文件）
uploadRouter.get('/progress/:uploadId', uploadController.getUploadProgress);

// 分片上传初始化
uploadRouter.post('/multipart/init', uploadController.initMultipartUpload);

// 上传分片
uploadRouter.post('/multipart/part', uploadController.uploadPart);

// 完成分片上传
uploadRouter.post('/multipart/complete', uploadController.completeMultipartUpload);