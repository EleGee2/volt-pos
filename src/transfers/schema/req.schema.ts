import Joi from 'joi';
import { uuidParamSchema } from '@common/joi';

export const transferIdParamSchema = uuidParamSchema;

export const listTransfersQuerySchema = Joi.object({
  status: Joi.string().valid('DRAFT', 'IN_TRANSIT', 'RECEIVED', 'CANCELLED').optional(),
  sourceLocationId: Joi.string().uuid().optional(),
  destLocationId: Joi.string().uuid().optional(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(50),
}).unknown(false);

const transferItemSchema = Joi.object({
  productId: Joi.string().uuid().required(),
  qtyDispatched: Joi.number().positive().required(),
}).unknown(false);

export const createTransferSchema = Joi.object({
  sourceLocationId: Joi.string().uuid().required(),
  destLocationId: Joi.string().uuid().required(),
  notes: Joi.string().max(1000).optional(),
  items: Joi.array().items(transferItemSchema).min(1).required(),
}).unknown(false);

export const updateTransferSchema = Joi.object({
  notes: Joi.string().max(1000).optional().allow(''),
  items: Joi.array().items(transferItemSchema).min(1).optional(),
}).unknown(false);

export const receiveTransferSchema = Joi.object({
  items: Joi.array()
    .items(
      Joi.object({
        productId: Joi.string().uuid().required(),
        qtyReceived: Joi.number().min(0).required(),
      }).unknown(false),
    )
    .min(1)
    .required(),
}).unknown(false);
