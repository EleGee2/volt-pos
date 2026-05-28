import Joi from 'joi';
import { uuidParamSchema } from '@common/joi';

export const categoryIdParamSchema = uuidParamSchema;

export const createCategorySchema = Joi.object({
  name: Joi.string().trim().min(1).max(255).required(),
}).unknown(false);

export const updateCategorySchema = Joi.object({
  name: Joi.string().trim().min(1).max(255).optional(),
}).unknown(false);
