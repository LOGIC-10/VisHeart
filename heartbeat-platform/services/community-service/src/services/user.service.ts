import axios from 'axios';
import { redis } from '../index';
import { logger } from '../utils/logger';

interface UserInfo {
  id: string;
  username: string;
  email: string;
  avatar?: string;
  firstName?: string;
  lastName?: string;
}

export async function getUserInfo(userId: string): Promise<UserInfo> {
  try {
    // 先尝试从缓存获取
    const cached = await redis.get(`user:${userId}`);
    if (cached) {
      return JSON.parse(cached);
    }

    // 从认证服务获取用户信息
    const response = await axios.get(`http://auth-service:3001/users/${userId}`, {
      headers: {
        'X-Internal-Request': 'true'
      }
    });

    const userInfo = response.data;

    // 缓存用户信息（1小时）
    await redis.setEx(`user:${userId}`, 3600, JSON.stringify(userInfo));

    return userInfo;
  } catch (error) {
    logger.error(`Failed to get user info for ${userId}:`, error);
    // 返回默认值
    return {
      id: userId,
      username: 'Unknown User',
      email: 'unknown@example.com'
    };
  }
}