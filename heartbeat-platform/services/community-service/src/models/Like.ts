import mongoose, { Schema, Document } from 'mongoose';

export interface ILike extends Document {
  userId: string;
  targetId: string;
  targetType: 'post' | 'comment';
  createdAt: Date;
}

const LikeSchema = new Schema<ILike>({
  userId: { type: String, required: true },
  targetId: { type: String, required: true },
  targetType: { 
    type: String, 
    required: true,
    enum: ['post', 'comment']
  }
}, {
  timestamps: { createdAt: true, updatedAt: false }
});

// 复合唯一索引，防止重复点赞
LikeSchema.index({ userId: 1, targetId: 1, targetType: 1 }, { unique: true });

export const Like = mongoose.model<ILike>('Like', LikeSchema);