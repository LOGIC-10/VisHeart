import { Request, Response } from 'express';
import { prisma, minioService } from '../index';
import { ImageService } from '../services/image.service';
import { EncryptionService } from '../services/encryption.service';
import { logger } from '../utils/logger';
import { fileTypeFromBuffer } from 'file-type';

const imageService = new ImageService();
const encryptionService = new EncryptionService();

export class UploadController {
  async uploadImage(req: Request, res: Response) {
    try {
      const userId = req['userId'];
      const file = req.file;

      if (!file) {
        return res.status(400).json({ error: 'No file provided' });
      }

      // 验证文件类型
      const fileType = await fileTypeFromBuffer(file.buffer);
      if (!fileType || !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(fileType.mime)) {
        return res.status(400).json({ error: 'Invalid image format' });
      }

      // 处理图片（压缩、调整大小等）
      const processedImage = await imageService.processImage(file.buffer, {
        maxWidth: 1920,
        maxHeight: 1080,
        quality: 85
      });

      // 生成缩略图
      const thumbnail = await imageService.generateThumbnail(processedImage);

      // 上传到MinIO
      const bucketName = minioService.getBucketName('images');
      const mainUpload = await minioService.uploadFile(bucketName, processedImage, {
        userId,
        originalName: file.originalname,
        mimeType: fileType.mime
      });

      const thumbnailUpload = await minioService.uploadFile(bucketName, thumbnail, {
        userId,
        originalName: `thumb_${file.originalname}`,
        mimeType: 'image/jpeg'
      });

      // 保存文件记录
      const fileRecord = await prisma.fileRecord.create({
        data: {
          userId,
          originalName: file.originalname,
          fileName: mainUpload.objectName,
          mimeType: fileType.mime,
          size: BigInt(processedImage.length),
          bucket: bucketName,
          objectName: mainUpload.objectName,
          checksum: mainUpload.checksum,
          isPublic: true,
          metadata: {
            thumbnail: thumbnailUpload.objectName,
            width: (await imageService.getImageMetadata(processedImage)).width,
            height: (await imageService.getImageMetadata(processedImage)).height
          }
        }
      });

      // 获取公开访问URL
      const url = await minioService.getPresignedUrl(bucketName, mainUpload.objectName, 86400);
      const thumbnailUrl = await minioService.getPresignedUrl(bucketName, thumbnailUpload.objectName, 86400);

      res.json({
        id: fileRecord.id,
        url,
        thumbnailUrl,
        size: Number(fileRecord.size),
        mimeType: fileRecord.mimeType,
        metadata: fileRecord.metadata
      });
    } catch (error) {
      logger.error('Upload image error:', error);
      res.status(500).json({ error: 'Failed to upload image' });
    }
  }

  async uploadImages(req: Request, res: Response) {
    try {
      const userId = req['userId'];
      const files = req.files as Express.Multer.File[];

      if (!files || files.length === 0) {
        return res.status(400).json({ error: 'No files provided' });
      }

      const uploadResults = await Promise.all(
        files.map(async (file) => {
          try {
            // 验证文件类型
            const fileType = await fileTypeFromBuffer(file.buffer);
            if (!fileType || !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(fileType.mime)) {
              return { error: `Invalid format for ${file.originalname}` };
            }

            // 处理图片
            const processedImage = await imageService.processImage(file.buffer);
            
            // 上传到MinIO
            const bucketName = minioService.getBucketName('images');
            const upload = await minioService.uploadFile(bucketName, processedImage, {
              userId,
              originalName: file.originalname,
              mimeType: fileType.mime
            });

            // 保存记录
            const fileRecord = await prisma.fileRecord.create({
              data: {
                userId,
                originalName: file.originalname,
                fileName: upload.objectName,
                mimeType: fileType.mime,
                size: BigInt(processedImage.length),
                bucket: bucketName,
                objectName: upload.objectName,
                checksum: upload.checksum,
                isPublic: true
              }
            });

            const url = await minioService.getPresignedUrl(bucketName, upload.objectName, 86400);

            return {
              id: fileRecord.id,
              url,
              originalName: file.originalname
            };
          } catch (error) {
            logger.error(`Failed to upload ${file.originalname}:`, error);
            return { error: `Failed to upload ${file.originalname}` };
          }
        })
      );

      res.json({ uploads: uploadResults });
    } catch (error) {
      logger.error('Upload images error:', error);
      res.status(500).json({ error: 'Failed to upload images' });
    }
  }

  async uploadAvatar(req: Request, res: Response) {
    try {
      const userId = req['userId'];
      const file = req.file;

      if (!file) {
        return res.status(400).json({ error: 'No file provided' });
      }

      // 验证文件类型
      const fileType = await fileTypeFromBuffer(file.buffer);
      if (!fileType || !['image/jpeg', 'image/png', 'image/webp'].includes(fileType.mime)) {
        return res.status(400).json({ error: 'Invalid image format' });
      }

      // 生成头像（裁剪为正方形）
      const avatar = await imageService.generateAvatar(file.buffer);

      // 上传到MinIO
      const bucketName = minioService.getBucketName('avatars');
      const upload = await minioService.uploadFile(bucketName, avatar, {
        userId,
        originalName: file.originalname,
        mimeType: 'image/png'
      });

      // 删除旧头像
      const oldAvatars = await prisma.fileRecord.findMany({
        where: {
          userId,
          bucket: bucketName
        },
        orderBy: {
          uploadedAt: 'desc'
        }
      });

      // 保存新头像记录
      const fileRecord = await prisma.fileRecord.create({
        data: {
          userId,
          originalName: file.originalname,
          fileName: upload.objectName,
          mimeType: 'image/png',
          size: BigInt(avatar.length),
          bucket: bucketName,
          objectName: upload.objectName,
          checksum: upload.checksum,
          isPublic: true
        }
      });

      // 删除旧头像文件
      for (const oldAvatar of oldAvatars) {
        await minioService.deleteFile(oldAvatar.bucket, oldAvatar.objectName);
        await prisma.fileRecord.delete({ where: { id: oldAvatar.id } });
      }

      const url = await minioService.getPresignedUrl(bucketName, upload.objectName, 86400);

      res.json({
        id: fileRecord.id,
        url,
        size: Number(fileRecord.size)
      });
    } catch (error) {
      logger.error('Upload avatar error:', error);
      res.status(500).json({ error: 'Failed to upload avatar' });
    }
  }

  async uploadAudio(req: Request, res: Response) {
    try {
      const userId = req['userId'];
      const file = req.file;

      if (!file) {
        return res.status(400).json({ error: 'No file provided' });
      }

      // 验证文件类型
      const fileType = await fileTypeFromBuffer(file.buffer);
      const allowedTypes = ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/aac', 'audio/mp4'];
      
      if (!fileType || !allowedTypes.includes(fileType.mime)) {
        return res.status(400).json({ error: 'Invalid audio format' });
      }

      // 加密音频文件
      const encrypted = encryptionService.encrypt(file.buffer, userId);

      // 上传到MinIO
      const bucketName = minioService.getBucketName('audio');
      const upload = await minioService.uploadFile(bucketName, encrypted.encrypted, {
        userId,
        originalName: file.originalname,
        mimeType: fileType.mime
      });

      // 保存文件记录
      const fileRecord = await prisma.fileRecord.create({
        data: {
          userId,
          originalName: file.originalname,
          fileName: upload.objectName,
          mimeType: fileType.mime,
          size: BigInt(file.buffer.length),
          bucket: bucketName,
          objectName: upload.objectName,
          checksum: upload.checksum,
          isEncrypted: true,
          metadata: {
            encryption: {
              salt: encrypted.salt,
              iv: encrypted.iv,
              tag: encrypted.tag
            }
          }
        }
      });

      res.json({
        id: fileRecord.id,
        originalName: file.originalname,
        size: Number(fileRecord.size),
        mimeType: fileRecord.mimeType,
        uploadedAt: fileRecord.uploadedAt
      });
    } catch (error) {
      logger.error('Upload audio error:', error);
      res.status(500).json({ error: 'Failed to upload audio' });
    }
  }

  async getUploadProgress(req: Request, res: Response) {
    // 实现上传进度追踪
    res.json({ progress: 100 });
  }

  async initMultipartUpload(req: Request, res: Response) {
    // 实现分片上传初始化
    res.json({ uploadId: 'multipart-upload-id' });
  }

  async uploadPart(req: Request, res: Response) {
    // 实现分片上传
    res.json({ partNumber: 1, etag: 'part-etag' });
  }

  async completeMultipartUpload(req: Request, res: Response) {
    // 实现分片上传完成
    res.json({ fileId: 'completed-file-id' });
  }
}