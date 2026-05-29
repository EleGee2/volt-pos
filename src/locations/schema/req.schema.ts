import Joi from 'joi';
import { uuidParamSchema } from '@common/joi';

export const locationIdParamSchema = uuidParamSchema;

export const locationUserIdParamSchema = Joi.object({
  id: Joi.string().uuid().required(),
  userId: Joi.string().uuid().required(),
}).unknown(false);

export const listLocationUsersQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(50),
}).unknown(false);

export const assignUserSchema = Joi.object({
  userId: Joi.string().uuid().required(),
  role: Joi.string().valid('CASHIER', 'MANAGER').required(),
}).unknown(false);

export const createLocationSchema = Joi.object({
  name: Joi.string().trim().min(1).max(255).required(),
  logoUrl: Joi.string().uri().optional(),
  phone: Joi.string().max(30).optional(),
  email: Joi.string().email({ tlds: { allow: false } }).optional(),
  addressStreet: Joi.string().max(255).optional(),
  addressCity: Joi.string().max(100).optional(),
  addressState: Joi.string().max(100).optional(),
  addressCountry: Joi.string().max(100).optional(),
  addressPostalCode: Joi.string().max(20).optional(),
  taxRegistrationNumber: Joi.string().max(100).optional(),
  currencyCode: Joi.string().length(3).optional(),
}).unknown(false);

export const updateLocationSchema = Joi.object({
  name: Joi.string().trim().min(1).max(255).optional(),
  logoUrl: Joi.string().uri().optional(),
  phone: Joi.string().max(30).optional(),
  email: Joi.string().email({ tlds: { allow: false } }).optional(),
  addressStreet: Joi.string().max(255).optional(),
  addressCity: Joi.string().max(100).optional(),
  addressState: Joi.string().max(100).optional(),
  addressCountry: Joi.string().max(100).optional(),
  addressPostalCode: Joi.string().max(20).optional(),
  taxRegistrationNumber: Joi.string().max(100).optional(),
  currencyCode: Joi.string().length(3).optional(),
  isActive: Joi.boolean().optional(),
}).unknown(false);
