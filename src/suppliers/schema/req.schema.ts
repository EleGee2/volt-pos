import Joi from 'joi';
import { uuidParamSchema } from '@common/joi';

export const supplierIdParamSchema = uuidParamSchema;

export const listSuppliersQuerySchema = Joi.object({
  search: Joi.string().trim().min(1).optional(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(50),
}).unknown(false);

export const createSupplierSchema = Joi.object({
  name: Joi.string().trim().min(1).max(255).required(),
  contactName: Joi.string().max(255).optional(),
  phone: Joi.string().max(30).optional(),
  email: Joi.string().email({ tlds: { allow: false } }).optional(),
  addressStreet: Joi.string().max(255).optional(),
  addressCity: Joi.string().max(100).optional(),
  addressState: Joi.string().max(100).optional(),
  addressCountry: Joi.string().max(100).optional(),
  addressPostalCode: Joi.string().max(20).optional(),
  taxRegistrationNumber: Joi.string().max(100).optional(),
  website: Joi.string().max(255).optional(),
  notes: Joi.string().optional(),
}).unknown(false);

export const updateSupplierSchema = Joi.object({
  name: Joi.string().trim().min(1).max(255).optional(),
  contactName: Joi.string().max(255).optional(),
  phone: Joi.string().max(30).optional(),
  email: Joi.string().email({ tlds: { allow: false } }).optional(),
  addressStreet: Joi.string().max(255).optional(),
  addressCity: Joi.string().max(100).optional(),
  addressState: Joi.string().max(100).optional(),
  addressCountry: Joi.string().max(100).optional(),
  addressPostalCode: Joi.string().max(20).optional(),
  taxRegistrationNumber: Joi.string().max(100).optional(),
  website: Joi.string().max(255).optional(),
  notes: Joi.string().optional(),
  isActive: Joi.boolean().optional(),
}).unknown(false);
