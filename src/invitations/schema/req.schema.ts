import Joi from 'joi';
import { uuidParamSchema } from '@common/joi';
import { RoleName } from '@prisma/client';

export const invitationIdParamSchema = uuidParamSchema;

export const listInvitationsQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(50),
}).unknown(false);

export const createInvitationSchema = Joi.object({
  email: Joi.string().email({ tlds: { allow: false } }).required(),
  role: Joi.string().valid(...Object.values(RoleName)).required(),
  locationId: Joi.string().uuid().optional(),
}).unknown(false);
