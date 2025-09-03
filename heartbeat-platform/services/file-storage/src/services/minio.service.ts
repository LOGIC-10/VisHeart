import * as Minio from 'minio';
import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { logger } from '../utils/logger';

export class MinioService {
  private client: Minio.Client;
  private buckets = {
    images: 'heartbeat-images',
    audio: 'heartbeat-audio',
    avatars: 'heartbeat-avatars',
    temp: 'heartbeat-temp'
  };

  constructor() {
    this.client = new Minio.Client({
      endPoint: process.env.MINIO_ENDPOINT || 'localhost',
      port: parseInt(process.env.MINIO_PORT || '9000'),
      useSSL: false,
      accessKey: process.env.MINIO_ACCESS_KEY || 'minioadmin',
      secretKey: process.env.MINIO_SECRET_KEY || 'minioadmin'
    });
  }

  async initializeBuckets() {
    try {
      for (const [key, bucketName] of Object.entries(this.buckets)) {
        const exists = await this.client.bucketExists(bucketName);
        if (!exists) {
          await this.client.makeBucket(bucketName, 'us-east-1');
          logger.info(`Created bucket: ${bucketName}`);

          // 设置bucket策略
          if (key === 'avatars' || key === 'images') {
            await this.setPublicReadPolicy(bucketName);
          }
        }
      }
    } catch (error) {
      logger.error('Failed to initialize buckets:', error);
      throw error;
    }
  }

  async checkHealth(): Promise<boolean> {
    try {
      await this.client.listBuckets();
      return true;
    } catch (error) {
      logger.error('MinIO health check failed:', error);
      return false;
    }
  }

  async uploadFile(
    bucketName: string,
    buffer: Buffer,
    metadata: {
      userId: string;
      originalName: string;
      mimeType: string;
    }
  ): Promise<{ objectName: string; checksum: string }> {
    try {
      const objectName = `${metadata.userId}/${uuidv4()}-${metadata.originalName}`;
      const checksum = crypto.createHash('md5').update(buffer).digest('hex');

      const metaData = {
        'Content-Type': metadata.mimeType,
        'X-User-Id': metadata.userId,
        'X-Checksum': checksum,
        'X-Original-Name': metadata.originalName
      };

      await this.client.putObject(
        bucketName,
        objectName,
        buffer,
        buffer.length,
        metaData
      );

      logger.info(`File uploaded: ${objectName} to ${bucketName}`);

      return { objectName, checksum };
    } catch (error) {
      logger.error('Failed to upload file:', error);
      throw error;
    }
  }

  async getFile(bucketName: string, objectName: string): Promise<Buffer> {
    try {
      const stream = await this.client.getObject(bucketName, objectName);
      const chunks: Buffer[] = [];
      
      return new Promise((resolve, reject) => {
        stream.on('data', (chunk) => chunks.push(chunk));
        stream.on('end', () => resolve(Buffer.concat(chunks)));
        stream.on('error', reject);
      });
    } catch (error) {
      logger.error('Failed to get file:', error);
      throw error;
    }
  }

  async deleteFile(bucketName: string, objectName: string): Promise<void> {
    try {
      await this.client.removeObject(bucketName, objectName);
      logger.info(`File deleted: ${objectName} from ${bucketName}`);
    } catch (error) {
      logger.error('Failed to delete file:', error);
      throw error;
    }
  }

  async getPresignedUrl(
    bucketName: string,
    objectName: string,
    expiry: number = 3600
  ): Promise<string> {
    try {
      return await this.client.presignedGetObject(bucketName, objectName, expiry);
    } catch (error) {
      logger.error('Failed to generate presigned URL:', error);
      throw error;
    }
  }

  async getPresignedUploadUrl(
    bucketName: string,
    objectName: string,
    expiry: number = 3600
  ): Promise<string> {
    try {
      return await this.client.presignedPutObject(bucketName, objectName, expiry);
    } catch (error) {
      logger.error('Failed to generate presigned upload URL:', error);
      throw error;
    }
  }

  private async setPublicReadPolicy(bucketName: string) {
    const policy = {
      Version: '2012-10-17',
      Statement: [
        {
          Effect: 'Allow',
          Principal: { AWS: ['*'] },
          Action: ['s3:GetObject'],
          Resource: [`arn:aws:s3:::${bucketName}/*`]
        }
      ]
    };

    await this.client.setBucketPolicy(bucketName, JSON.stringify(policy));
    logger.info(`Set public read policy for bucket: ${bucketName}`);
  }

  getBucketName(type: keyof typeof MinioService.prototype.buckets): string {
    return this.buckets[type];
  }
}