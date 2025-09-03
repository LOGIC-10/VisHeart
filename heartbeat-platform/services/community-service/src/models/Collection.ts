import mongoose, { Schema, Document } from 'mongoose';

export interface ICollection extends Document {
  userId: string;
  postId: string;
  createdAt: Date;
}

const CollectionSchema = new Schema<ICollection>({
  userId: { type: String, required: true },
  postId: { type: String, required: true }
}, {
  timestamps: { createdAt: true, updatedAt: false }
});

// 复合唯一索引
CollectionSchema.index({ userId: 1, postId: 1 }, { unique: true });
CollectionSchema.index({ userId: 1, createdAt: -1 });

export const Collection = mongoose.model<ICollection>('Collection', CollectionSchema);