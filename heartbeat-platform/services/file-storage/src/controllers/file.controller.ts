import { Request, Response } from 'express';
import { prisma, minioService } from '../index';
import { EncryptionService } from '../services/encryption.service';
import { logger } from '../utils/logger';

const encryptionService = new EncryptionService();

export class FileController {
  async getFileInfo(req: Request, res: Response) {
    try {
      const userId = req['userId'];
      const { fileId } = req.params;

      const file = await prisma.fileRecord.findFirst({
        where: {
          id: fileId,
          userId
        }
      });

      if (!file) {
        return res.status(404).json({ error: 'File not found' });
      }

      res.json({
        id: file.id,
        originalName: file.originalName,
        mimeType: file.mimeType,
        size: Number(file.size),
        isPublic: file.isPublic,
        uploadedAt: file.uploadedAt,
        metadata: file.metadata
      });
    } catch (error) {
      logger.error('Get file info error:', error);
      res.status(500).json({ error: 'Failed to get file info' });
    }
  }

  async downloadFile(req: Request, res: Response) {
    try {
      const userId = req['userId'];
      const { fileId } = req.params;

      const file = await prisma.fileRecord.findFirst({
        where: {
          id: fileId,
          userId
        }
      });

      if (!file) {
        return res.status(404).json({ error: 'File not found' });
      }

      // 获取文件
      let fileBuffer = await minioService.getFile(file.bucket, file.objectName);

      // 如果文件是加密的，解密
      if (file.isEncrypted && file.metadata?.encryption) {
        const { salt, iv, tag } = file.metadata.encryption as any;
        fileBuffer = encryptionService.decrypt(
          fileBuffer,
          userId,
          salt,
          iv,
          tag
        );
      }

      // 更新最后访问时间
      await prisma.fileRecord.update({
        where: { id: file.id },
        data: { lastAccessed: new Date() }
      });

      // 设置响应头
      res.setHeader('Content-Type', file.mimeType);
      res.setHeader('Content-Disposition', `attachment; filename="${file.originalName}"`);
      res.setHeader('Content-Length', fileBuffer.length.toString());

      res.send(fileBuffer);
    } catch (error) {
      logger.error('Download file error:', error);
      res.status(500).json({ error: 'Failed to download file' });
    }
  }

  async getPublicFile(req: Request, res: Response) {
    try {
      const { fileId } = req.params;

      const file = await prisma.fileRecord.findFirst({
        where: {
          id: fileId,
          isPublic: true
        }
      });

      if (!file) {
        return res.status(404).json({ error: 'File not found' });
      }

      // 重定向到预签名URL
      const url = await minioService.getPresignedUrl(file.bucket, file.objectName);
      res.redirect(url);
    } catch (error) {
      logger.error('Get public file error:', error);
      res.status(500).json({ error: 'Failed to get file' });
    }
  }

  async getPresignedUrl(req: Request, res: Response) {
    try {
      const userId = req['userId'];
      const { fileId } = req.params;
      const { expires = 3600 } = req.query;

      const file = await prisma.fileRecord.findFirst({
        where: {
          id: fileId,
          userId
        }
      });

      if (!file) {
        return res.status(404).json({ error: 'File not found' });
      }

      const url = await minioService.getPresignedUrl(
        file.bucket,
        file.objectName,
        Number(expires)
      );

      res.json({ url, expires: Number(expires) });
    } catch (error) {
      logger.error('Get presigned URL error:', error);
      res.status(500).json({ error: 'Failed to get URL' });
    }
  }

  async deleteFile(req: Request, res: Response) {
    try {
      const userId = req['userId'];
      const { fileId } = req.params;

      const file = await prisma.fileRecord.findFirst({
        where: {
          id: fileId,
          userId
        }
      });

      if (!file) {
        return res.status(404).json({ error: 'File not found' });
      }

      // 从MinIO删除文件
      await minioService.deleteFile(file.bucket, file.objectName);

      // 如果有缩略图，也删除
      if (file.metadata?.thumbnail) {
        await minioService.deleteFile(file.bucket, file.metadata.thumbnail as string);
      }

      // 从数据库删除记录
      await prisma.fileRecord.delete({
        where: { id: file.id }
      });

      res.json({ message: 'File deleted successfully' });
    } catch (error) {
      logger.error('Delete file error:', error);
      res.status(500).json({ error: 'Failed to delete file' });
    }
  }

  async getUserFiles(req: Request, res: Response) {
    try {
      const userId = req['userId'];
      const { page = 1, limit = 20, type } = req.query;
      const skip = (Number(page) - 1) * Number(limit);

      const where: any = { userId };
      if (type) {
        where.mimeType = { startsWith: String(type) };
      }

      const [files, total] = await Promise.all([
        prisma.fileRecord.findMany({
          where,
          skip,
          take: Number(limit),
          orderBy: { uploadedAt: 'desc' },
          select: {
            id: true,
            originalName: true,
            mimeType: true,
            size: true,
            isPublic: true,
            uploadedAt: true,
            metadata: true
          }
        }),
        prisma.fileRecord.count({ where })
      ]);

      res.json({
        files: files.map(f => ({
          ...f,
          size: Number(f.size)
        })),
        pagination: {
          total,
          page: Number(page),
          limit: Number(limit),
          pages: Math.ceil(total / Number(limit))
        }
      });
    } catch (error) {
      logger.error('Get user files error:', error);
      res.status(500).json({ error: 'Failed to get files' });
    }
  }

  async batchDeleteFiles(req: Request, res: Response) {
    try {
      const userId = req['userId'];
      const { fileIds } = req.body;

      if (!Array.isArray(fileIds) || fileIds.length === 0) {
        return res.status(400).json({ error: 'Invalid file IDs' });
      }

      const files = await prisma.fileRecord.findMany({
        where: {
          id: { in: fileIds },
          userId
        }
      });

      // 批量删除MinIO文件
      await Promise.all(
        files.map(file => 
          minioService.deleteFile(file.bucket, file.objectName)
        )
      );

      // 批量删除数据库记录
      await prisma.fileRecord.deleteMany({
        where: {
          id: { in: fileIds },
          userId
        }
      });

      res.json({ 
        message: 'Files deleted successfully',
        deletedCount: files.length
      });
    } catch (error) {
      logger.error('Batch delete files error:', error);
      res.status(500).json({ error: 'Failed to delete files' });
    }
  }
}