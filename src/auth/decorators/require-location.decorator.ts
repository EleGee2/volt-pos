import { UseGuards, applyDecorators } from '@nestjs/common';
import { LocationGuard } from '../guards/location.guard';

export function RequiresLocation() {
  return applyDecorators(UseGuards(LocationGuard));
}
