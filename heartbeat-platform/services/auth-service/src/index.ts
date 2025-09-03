import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import 'express-async-errors';
import { PrismaClient } from '@prisma/client';
import { createClient } from 'redis';
import { authRouter } from './routes/auth.routes';
import { userRouter } from './routes/user.routes';
import { errorHandler } from './middleware/errorHandler';
import { logger } from './utils/logger';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// 初始化Prisma
export const prisma = new PrismaClient();

// 初始化Redis
export const redis = createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379'
});

redis.on('error', err => logger.error('Redis Client Error', err));

// 中间件
app.use(helmet());
app.use(cors());
app.use(express.json());

// 健康检查
app.get('/health', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    await redis.ping();
    res.json({ status: 'healthy', timestamp: new Date().toISOString() });
  } catch (error) {
    res.status(503).json({ status: 'unhealthy', error: error.message });
  }
});

// 路由
app.use('/auth', authRouter);
app.use('/users', userRouter);

// 错误处理
app.use(errorHandler);

// 启动服务器
async function start() {
  try {
    await redis.connect();
    logger.info('Connected to Redis');
    
    app.listen(PORT, () => {
      logger.info(`Auth Service running on port ${PORT}`);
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
  await redis.quit();
  process.exit(0);
});