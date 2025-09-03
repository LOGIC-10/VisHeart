import mongoose, { Schema, Document } from 'mongoose';

export interface IComment extends Document {
  postId: string;
  userId: string;
  userEmail: string;
  username: string;
  userAvatar?: string;
  content: string;
  parentId?: string;
  likes: number;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CommentSchema = new Schema<IComment>({
  postId: { type: String, required: true, index: true },
  userId: { type: String, required: true },
  userEmail: { type: String, required: true },
  username: { type: String, required: true },
  userAvatar: { type: String },
  content: { type: String, required: true, maxlength: 1000 },
  parentId: { type: String, index: true },
  likes: { type: Number, default: 0 },
  isDeleted: { type: Boolean, default: false }
}, {
  timestamps: true
});

// 索引
CommentSchema.index({ postId: 1, createdAt: -1 });
CommentSchema.index({ userId: 1 });

export const Comment = mongoose.model<IComment>('Comment', CommentSchema);