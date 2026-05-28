import Joi from 'joi';

export const signupSchema = Joi.object({
  organizationName: Joi.string().trim().min(1).max(255).required(),
  locationName: Joi.string().trim().min(1).max(255).required(),
  firstName: Joi.string().trim().min(1).max(100).required(),
  lastName: Joi.string().trim().min(1).max(100).required(),
  email: Joi.string().email({ tlds: { allow: false } }).required(),
  password: Joi.string().min(8).required(),
}).unknown(false);

export const loginSchema = Joi.object({
  email: Joi.string().email({ tlds: { allow: false } }).required(),
  password: Joi.string().required(),
}).unknown(false);

export const refreshTokenSchema = Joi.object({
  refreshToken: Joi.string().required(),
}).unknown(false);

export const forgotPasswordSchema = Joi.object({
  email: Joi.string().email({ tlds: { allow: false } }).required(),
}).unknown(false);

export const resetPasswordSchema = Joi.object({
  email: Joi.string().email({ tlds: { allow: false } }).required(),
  token: Joi.string().required(),
  newPassword: Joi.string().min(8).required(),
}).unknown(false);

export const acceptInvitationSchema = Joi.object({
  email: Joi.string().email({ tlds: { allow: false } }).required(),
  token: Joi.string().required(),
  firstName: Joi.string().trim().min(1).max(100).required(),
  lastName: Joi.string().trim().min(1).max(100).required(),
  password: Joi.string().min(8).required(),
}).unknown(false);

export const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: Joi.string().min(8).required(),
}).unknown(false);

export const switchLocationSchema = Joi.object({
  locationId: Joi.string().uuid().required(),
}).unknown(false);
