import Joi from 'joi';

export const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  username: Joi.string().alphanum().min(3).max(30).required(),
  password: Joi.string().min(8).required(),
  firstName: Joi.string().max(50),
  lastName: Joi.string().max(50)
});

export const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
});

export const updateUserSchema = Joi.object({
  firstName: Joi.string().max(50),
  lastName: Joi.string().max(50),
  bio: Joi.string().max(500),
  avatar: Joi.string().uri(),
  currentPassword: Joi.string().min(8),
  newPassword: Joi.string().min(8)
}).and('currentPassword', 'newPassword');