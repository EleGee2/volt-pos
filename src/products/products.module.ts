import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ProductsService } from './products.service';
import { ProductsController } from './products.controller';
import { ProductImportProcessor } from './import/product-import.processor';

@Module({
  imports: [BullModule.registerQueue({ name: 'product-import' })],
  controllers: [ProductsController],
  providers: [ProductsService, ProductImportProcessor],
  exports: [ProductsService],
})
export class ProductsModule {}
