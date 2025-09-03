import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import 'express-async-errors';
import { PrismaClient } from '@prisma/client';

import { uploadRouter } from './routes/upload.routes';
import { fileRouter } from './routes/file.routes';
import { errorHandler } from './middleware/errorHandler';
import { logger } from './utils/logger';
import { MinioService } from './services/minio.service';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3004;

// 初始化Prisma
export const prisma = new PrismaClient();

// 初始化MinIO服务
export const minioService = new MinioService();

// 中间件
app.use(helmet());
app.use(cors());
app.use(express.json());

// 健康检查
app.get('/health', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    const minioHealthy = await minioService.checkHealth();
    
    res.json({ 
      status: minioHealthy ? 'healthy' : 'unhealthy',
      services: {
        database: 'healthy',
        minio: minioHealthy ? 'healthy' : 'unhealthy'
      },
      timestamp: new Date().toISOString() 
    });
  } catch (error) {
    res.status(503).json({ 
      status: 'unhealthy', 
      error: error.message 
    });
  }
});

// 路由
app.use('/upload', uploadRouter);
app.use('/files', fileRouter);

// 错误处理
app.use(errorHandler);

// 启动服务器
async function start() {
  try {
    // 初始化MinIO buckets
    await minioService.initializeBuckets();
    
    app.listen(PORT, () => {
      logger.info(`File Storage Service running on port ${PORT}`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

start();

// 优雅关闭
process.on('SIGTERM', async () => {
  logger.info('SIGTERM signal received.');
  await prisma.$disconnect();
  process.exit(0);
});