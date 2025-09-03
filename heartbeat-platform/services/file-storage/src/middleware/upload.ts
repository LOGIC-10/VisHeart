import multer from 'multer';
import { Request } from 'express';

// 使用内存存储
const storage = multer.memoryStorage();

// 文件过滤器
const fileFilter = (
  req: Request,
  file: Express.Multer.File,
  callback: multer.FileFilterCallback
) => {
  // 根据路由判断允许的文件类型
  const route = req.path;
  
  if (route.includes('image') || route.includes('avatar')) {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(file.originalname.toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (extname && mimetype) {
      return callback(null, true);
    } else {
      return callback(new Error('Only image files are allowed'));
    }
  }
  
  if (route.includes('audio')) {
    const allowedTypes = /mp3|wav|ogg|aac|m4a|flac/;
    const extname = allowedTypes.test(file.originalname.toLowerCase());
    
    if (extname) {
      return callback(null, true);
    } else {
      return callback(new Error('Only audio files are allowed'));
    }
  }
  
  // 默认允许所有文件
  callback(null, true);
};

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB
    files: 10
  }
});