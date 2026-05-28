import Joi from 'joi';
import { uuidParamSchema } from '@common/joi';

export const brandIdParamSchema = uuidParamSchema;

export const listBrandsQuerySchema = Joi.object({
  search: Joi.string().trim().min(1).optional(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(50),
}).unknown(false);

export const createBrandSchema = Joi.object({
  name: Joi.string().trim().min(1).max(255).required(),
  logoUrl: Joi.string().uri().optional(),
  website: Joi.string().max(255).optional(),
}).unknown(false);

export const updateBrandSchema = Joi.object({
  name: Joi.string().trim().min(1).max(255).optional(),
  logoUrl: Joi.string().uri().optional(),
  website: Joi.string().max(255).optional(),
  isActive: Joi.boolean().optional(),
}).unknown(false);
