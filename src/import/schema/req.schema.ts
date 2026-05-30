import Joi from 'joi';

export const importJobIdParamSchema = Joi.object({
  jobId: Joi.string().uuid().required(),
}).unknown(false);

export const importProductSchema = Joi.object({
  fileUrl: Joi.string().uri({ scheme: ['https'] }).required(),
  quantityMode: Joi.string().valid('set', 'increment').default('set'),
}).unknown(false);

export const listImportJobsQuerySchema = Joi.object({
  entityType: Joi.string().valid('product').optional(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(50),
}).unknown(false);

export const importJobErrorsQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(50),
}).unknown(false);
