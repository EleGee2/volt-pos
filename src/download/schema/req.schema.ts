import Joi from 'joi';
import { uuidParamSchema } from '@common/joi';

export const downloadIdParamSchema = uuidParamSchema;

export const listDownloadsQuerySchema = Joi.object({
  entityType: Joi.string().valid('product', 'customer').optional(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(50),
}).unknown(false);

const filtersSchema = Joi.object({
  locationId: Joi.string().uuid().optional(),
  isActive: Joi.boolean().optional(),
  dateFrom: Joi.string().isoDate().optional(),
  dateTo: Joi.string().isoDate().optional(),
}).unknown(false);

export const queueProductDownloadSchema = Joi.object({
  filters: filtersSchema.optional(),
  columns: Joi.array().items(Joi.string().trim().min(1)).optional().default([]),
}).unknown(false);

export const queueCustomerDownloadSchema = Joi.object({
  filters: filtersSchema.optional(),
  columns: Joi.array().items(Joi.string().trim().min(1)).optional().default([]),
}).unknown(false);
