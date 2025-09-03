import mongoose, { Schema, Document } from 'mongoose';

export interface IPost extends Document {
  userId: string;
  userEmail: string;
  username: string;
  userAvatar?: string;
  title: string;
  content: string;
  images: string[];
  tags: string[];
  category: 'experience' | 'question' | 'knowledge' | 'other';
  likes: number;
  comments: number;
  views: number;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const PostSchema = new Schema<IPost>({
  userId: { type: String, required: true, index: true },
  userEmail: { type: String, required: true },
  username: { type: String, required: true },
  userAvatar: { type: String },
  title: { type: String, required: true, maxlength: 200 },
  content: { type: String, required: true, maxlength: 5000 },
  images: [{ type: String }],
  tags: [{ type: String, maxlength: 20 }],
  category: { 
    type: String, 
    enum: ['experience', 'question', 'knowledge', 'other'],
    default: 'other'
  },
  likes: { type: Number, default: 0 },
  comments: { type: Number, default: 0 },
  views: { type: Number, default: 0 },
  isPublished: { type: Boolean, default: true }
}, {
  timestamps: true
});

// 索引
PostSchema.index({ createdAt: -1 });
PostSchema.index({ likes: -1 });
PostSchema.index({ tags: 1 });
PostSchema.index({ category: 1 });
PostSchema.index({ title: 'text', content: 'text' });

export const Post = mongoose.model<IPost>('Post', PostSchema);