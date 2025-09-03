import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../index';
import { logger } from '../utils/logger';

export class UserController {
  async getProfile(req: Request, res: Response) {
    try {
      const userId = req['userId'];
      
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          username: true,
          firstName: true,
          lastName: true,
          avatar: true,
          bio: true,
          createdAt: true
        }
      });

      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.json(user);
    } catch (error) {
      logger.error('Get profile error:', error);
      res.status(500).json({ error: 'Failed to get profile' });
    }
  }

  async updateProfile(req: Request, res: Response) {
    try {
      const userId = req['userId'];
      const { firstName, lastName, bio, avatar, currentPassword, newPassword } = req.body;

      const updateData: any = {};
      
      if (firstName !== undefined) updateData.firstName = firstName;
      if (lastName !== undefined) updateData.lastName = lastName;
      if (bio !== undefined) updateData.bio = bio;
      if (avatar !== undefined) updateData.avatar = avatar;

      // 如果要更新密码
      if (newPassword) {
        if (!currentPassword) {
          return res.status(400).json({ error: 'Current password required' });
        }

        const user = await prisma.user.findUnique({
          where: { id: userId }
        });

        const isValidPassword = await bcrypt.compare(currentPassword, user.password);
        if (!isValidPassword) {
          return res.status(401).json({ error: 'Invalid current password' });
        }

        updateData.password = await bcrypt.hash(newPassword, 10);
      }

      const updatedUser = await prisma.user.update({
        where: { id: userId },
        data: updateData,
        select: {
          id: true,
          email: true,
          username: true,
          firstName: true,
          lastName: true,
          avatar: true,
          bio: true
        }
      });

      logger.info(`Profile updated for user: ${updatedUser.email}`);

      res.json(updatedUser);
    } catch (error) {
      logger.error('Update profile error:', error);
      res.status(500).json({ error: 'Failed to update profile' });
    }
  }

  async deleteAccount(req: Request, res: Response) {
    try {
      const userId = req['userId'];
      const { password } = req.body;

      if (!password) {
        return res.status(400).json({ error: 'Password required' });
      }

      const user = await prisma.user.findUnique({
        where: { id: userId }
      });

      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ error: 'Invalid password' });
      }

      // 软删除
      await prisma.user.update({
        where: { id: userId },
        data: { isActive: false }
      });

      logger.info(`Account deactivated: ${user.email}`);

      res.json({ message: 'Account deleted successfully' });
    } catch (error) {
      logger.error('Delete account error:', error);
      res.status(500).json({ error: 'Failed to delete account' });
    }
  }
}