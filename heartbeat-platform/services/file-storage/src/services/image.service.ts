import sharp from 'sharp';
import { logger } from '../utils/logger';

export class ImageService {
  async processImage(
    buffer: Buffer,
    options: {
      maxWidth?: number;
      maxHeight?: number;
      quality?: number;
      format?: 'jpeg' | 'png' | 'webp';
    } = {}
  ): Promise<Buffer> {
    try {
      const { 
        maxWidth = 1920, 
        maxHeight = 1080, 
        quality = 85,
        format = 'jpeg' 
      } = options;

      let sharpInstance = sharp(buffer);

      // 获取图片元数据
      const metadata = await sharpInstance.metadata();

      // 只在需要时调整大小
      if (metadata.width > maxWidth || metadata.height > maxHeight) {
        sharpInstance = sharpInstance.resize(maxWidth, maxHeight, {
          fit: 'inside',
          withoutEnlargement: true
        });
      }

      // 转换格式和压缩
      switch (format) {
        case 'jpeg':
          sharpInstance = sharpInstance.jpeg({ quality, progressive: true });
          break;
        case 'png':
          sharpInstance = sharpInstance.png({ quality, compressionLevel: 9 });
          break;
        case 'webp':
          sharpInstance = sharpInstance.webp({ quality });
          break;
      }

      return await sharpInstance.toBuffer();
    } catch (error) {
      logger.error('Image processing failed:', error);
      throw new Error('Failed to process image');
    }
  }

  async generateThumbnail(
    buffer: Buffer,
    width: number = 200,
    height: number = 200
  ): Promise<Buffer> {
    try {
      return await sharp(buffer)
        .resize(width, height, {
          fit: 'cover',
          position: 'center'
        })
        .jpeg({ quality: 80 })
        .toBuffer();
    } catch (error) {
      logger.error('Thumbnail generation failed:', error);
      throw new Error('Failed to generate thumbnail');
    }
  }

  async generateAvatar(
    buffer: Buffer,
    size: number = 256
  ): Promise<Buffer> {
    try {
      return await sharp(buffer)
        .resize(size, size, {
          fit: 'cover',
          position: 'center'
        })
        .png({ quality: 90 })
        .toBuffer();
    } catch (error) {
      logger.error('Avatar generation failed:', error);
      throw new Error('Failed to generate avatar');
    }
  }

  async getImageMetadata(buffer: Buffer): Promise<sharp.Metadata> {
    try {
      return await sharp(buffer).metadata();
    } catch (error) {
      logger.error('Failed to get image metadata:', error);
      throw new Error('Failed to get image metadata');
    }
  }
}