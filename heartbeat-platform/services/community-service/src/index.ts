import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import 'express-async-errors';
import { createClient } from 'redis';

import { postRouter } from './routes/post.routes';
import { commentRouter } from './routes/comment.routes';
import { likeRouter } from './routes/like.routes';
import { errorHandler } from './middleware/errorHandler';
import { logger } from './utils/logger';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3003;

// Redis客户端
export const redis = createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379'
});

redis.on('error', err => logger.error('Redis Client Error', err));

// 中间件
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 健康检查
app.get('/health', async (req, res) => {
  try {
    const mongoStatus = mongoose.connection.readyState === 1 ? 'healthy' : 'unhealthy';
    await redis.ping();
    res.json({ 
      status: 'healthy', 
      mongodb: mongoStatus,
      redis: 'healthy',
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
app.use('/posts', postRouter);
app.use('/comments', commentRouter);
app.use('/likes', likeRouter);

// 错误处理
app.use(errorHandler);

// 启动服务器
async function start() {
  try {
    // 连接MongoDB
    await mongoose.connect(process.env.MONGODB_URL || 'mongodb://localhost:27017/heartbeat_community');
    logger.info('Connected to MongoDB');
    
    // 连接Redis
    await redis.connect();
    logger.info('Connected to Redis');
    
    app.listen(PORT, () => {
      logger.info(`Community Service running on port ${PORT}`);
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
  await mongoose.connection.close();
  await redis.quit();
  process.exit(0);
});