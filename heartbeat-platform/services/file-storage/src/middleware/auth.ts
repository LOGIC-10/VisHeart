import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

export const authMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const userId = req.headers['x-user-id'] as string;
  const userEmail = req.headers['x-user-email'] as string;

  if (!userId || !userEmail) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  req['userId'] = userId;
  req['userEmail'] = userEmail;

  next();
};