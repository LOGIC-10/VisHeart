import Joi from 'joi';

export const createPostSchema = Joi.object({
  title: Joi.string().min(1).max(200).required(),
  content: Joi.string().min(1).max(5000).required(),
  tags: Joi.array().items(Joi.string().max(20)).max(5),
  category: Joi.string().valid('experience', 'question', 'knowledge', 'other').default('other')
});

export const updatePostSchema = Joi.object({
  title: Joi.string().min(1).max(200),
  content: Joi.string().min(1).max(5000),
  tags: Joi.array().items(Joi.string().max(20)).max(5),
  category: Joi.string().valid('experience', 'question', 'knowledge', 'other')
});

export const createCommentSchema = Joi.object({
  postId: Joi.string().required(),
  content: Joi.string().min(1).max(1000).required(),
  parentId: Joi.string()
});