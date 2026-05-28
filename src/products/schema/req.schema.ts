import Joi from 'joi';
import { UnitOfMeasure } from '@prisma/client';
import { uuidParamSchema } from '@common/joi';

export const productIdParamSchema = uuidParamSchema;

export const bundleComponentParamSchema = Joi.object({
  id: Joi.string().uuid().required(),
  componentId: Joi.string().uuid().required(),
}).unknown(false);

export const jobIdParamSchema = Joi.object({
  jobId: Joi.string().required(),
}).unknown(false);

export const listProductsQuerySchema = Joi.object({
  search: Joi.string().trim().min(1).optional(),
  categoryId: Joi.string().uuid().optional(),
  brandId: Joi.string().uuid().optional(),
  supplierId: Joi.string().uuid().optional(),
  parentOnly: Joi.boolean().optional(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(50),
}).unknown(false);

export const createProductSchema = Joi.object({
  name: Joi.string().trim().min(1).max(255).required(),
  sku: Joi.string().trim().min(1).max(100).required(),
  barcode: Joi.string().trim().max(100).optional(),
  categoryId: Joi.string().uuid().optional(),
  unitOfMeasure: Joi.string().valid(...Object.values(UnitOfMeasure)).required(),
  costPrice: Joi.number().min(0).required(),
  sellingPrice: Joi.number().min(0).required(),
  taxRate: Joi.number().min(-1).optional(),
  reorderLevel: Joi.number().min(0).optional(),
  isBundle: Joi.boolean().optional(),
  description: Joi.string().optional(),
  imageUrl: Joi.string().uri().optional(),
  minSaleQty: Joi.number().min(0).optional(),
  attributes: Joi.object().optional(),
  parentProductId: Joi.string().uuid().optional(),
  variantLabel: Joi.string().max(255).optional(),
  brandId: Joi.string().uuid().optional(),
  supplierId: Joi.string().uuid().optional(),
}).unknown(false);

export const updateProductSchema = Joi.object({
  name: Joi.string().trim().min(1).max(255).optional(),
  barcode: Joi.string().trim().max(100).optional(),
  categoryId: Joi.string().uuid().optional(),
  unitOfMeasure: Joi.string().valid(...Object.values(UnitOfMeasure)).optional(),
  costPrice: Joi.number().min(0).optional(),
  sellingPrice: Joi.number().min(0).optional(),
  taxRate: Joi.number().min(-1).optional(),
  reorderLevel: Joi.number().min(0).optional(),
  isActive: Joi.boolean().optional(),
  isBundle: Joi.boolean().optional(),
  description: Joi.string().optional(),
  imageUrl: Joi.string().uri().optional(),
  minSaleQty: Joi.number().min(0).optional(),
  attributes: Joi.object().optional(),
  variantLabel: Joi.string().max(255).optional(),
  brandId: Joi.string().uuid().optional(),
  supplierId: Joi.string().uuid().optional(),
  managerId: Joi.string().uuid().optional(),
  managerPin: Joi.string().optional(),
}).unknown(false);

export const addBundleComponentSchema = Joi.object({
  componentProductId: Joi.string().uuid().required(),
  quantity: Joi.number().min(0.001).required(),
}).unknown(false);

export const importProductSchema = Joi.object({
  fileUrl: Joi.string().uri({ scheme: ['https'] }).required(),
}).unknown(false);
