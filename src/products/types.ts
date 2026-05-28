import {
  CreateProductDto,
  UpdateProductDto,
  ListProductsQueryDto,
  AddBundleComponentDto,
} from './dto/req.dto';

export type CreateProductArg = CreateProductDto;

export type UpdateProductArg = UpdateProductDto;

export type ListProductsArg = ListProductsQueryDto;

export type AddBundleComponentArg = AddBundleComponentDto;
