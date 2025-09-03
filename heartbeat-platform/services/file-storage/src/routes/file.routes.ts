import { Router } from 'express';
import { FileController } from '../controllers/file.controller';
import { authMiddleware } from '../middleware/auth';

export const fileRouter = Router();
const fileController = new FileController();

// 公开路由 - 获取公开文件
fileRouter.get('/public/:fileId', fileController.getPublicFile);

// 需要认证的路由
fileRouter.use(authMiddleware);

// 获取文件信息
fileRouter.get('/:fileId/info', fileController.getFileInfo);

// 下载文件
fileRouter.get('/:fileId/download', fileController.downloadFile);

// 获取文件的预签名URL
fileRouter.get('/:fileId/url', fileController.getPresignedUrl);

// 删除文件
fileRouter.delete('/:fileId', fileController.deleteFile);

// 获取用户的文件列表
fileRouter.get('/user/list', fileController.getUserFiles);

// 批量删除文件
fileRouter.post('/batch/delete', fileController.batchDeleteFiles);