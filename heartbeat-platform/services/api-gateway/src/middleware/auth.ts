import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { ClientRequest } from 'http';
import { logger } from '../utils/logger';

const JWT_SECRET = process.env.JWT_SECRET || 'heartbeat_jwt_secret_2024';

export const authMiddleware = (proxyReq: ClientRequest, req: Request, res: Response) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  
  if (!token) {
    logger.warn('No token provided in request');
    return;
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    // 将用户信息添加到代理请求头中
    proxyReq.setHeader('X-User-Id', decoded.userId);
    proxyReq.setHeader('X-User-Email', decoded.email);
    logger.info(`Authenticated request for user: ${decoded.email}`);
  } catch (error) {
    logger.error('Invalid token:', error);
  }
};