import Joi from 'joi';
import { uuidParamSchema } from '@common/joi';

export const userIdParamSchema = uuidParamSchema;

export const listUserLocationsQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(50),
}).unknown(false);
