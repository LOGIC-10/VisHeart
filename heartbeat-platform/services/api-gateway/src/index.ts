import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { logger } from './utils/logger';
import { authMiddleware } from './middleware/auth';
import { rateLimiter } from './middleware/rateLimiter';
import { errorHandler } from './middleware/errorHandler';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8080;

// 基础中间件
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 速率限制
app.use('/api', rateLimiter);

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// 服务路由配置
const services = {
  '/api/auth': {
    target: process.env.AUTH_SERVICE_URL || 'http://auth-service:3001',
    changeOrigin: true,
    pathRewrite: { '^/api/auth': '' }
  },
  '/api/analysis': {
    target: process.env.ANALYSIS_SERVICE_URL || 'http://heartbeat-analysis:8001',
    changeOrigin: true,
    pathRewrite: { '^/api/analysis': '' },
    onProxyReq: authMiddleware
  },
  '/api/community': {
    target: process.env.COMMUNITY_SERVICE_URL || 'http://community-service:3003',
    changeOrigin: true,
    pathRewrite: { '^/api/community': '' },
    onProxyReq: authMiddleware
  },
  '/api/files': {
    target: process.env.FILE_SERVICE_URL || 'http://file-storage:3004',
    changeOrigin: true,
    pathRewrite: { '^/api/files': '' },
    onProxyReq: authMiddleware
  }
};

// 配置代理
Object.keys(services).forEach(path => {
  app.use(path, createProxyMiddleware(services[path]));
});

// 错误处理
app.use(errorHandler);

// 启动服务器
app.listen(PORT, () => {
  logger.info(`API Gateway running on port ${PORT}`);
  logger.info('Service routes configured:', Object.keys(services));
});