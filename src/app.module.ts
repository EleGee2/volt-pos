import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import { ThrottlerModule } from '@nestjs/throttler';
import { LoggerModule } from 'nestjs-pino';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { ProductsModule } from './products/products.module';
import { CategoriesModule } from './categories/categories.module';
import { LocationsModule } from './locations/locations.module';
import { InvitationsModule } from './invitations/invitations.module';
import { BrandsModule } from './brands/brands.module';
import { SuppliersModule } from './suppliers/suppliers.module';
import { configModuleOpts } from './config/env.config';
import { bullConfigOpts } from './config/bull.config';
import { loggerModuleOpts } from './config/logger.config';
import { appThrottlerProvider, throttlerModuleOpts } from './config/throttler.config';
import { QueueModule } from './queue/queue.module';
import { CacheModule } from './cache/cache.module';
import { CronModule } from './cron/cron.module';
import { appValidationProvider } from '@common/joi';
import { ImportModule } from './import/import.module';
import { DownloadModule } from './download/download.module';
import { S3Module } from './s3/s3.module';
import { TransfersModule } from './transfers/transfers.module';

@Module({
  imports: [
    ConfigModule.forRoot({ ...configModuleOpts }),
    LoggerModule.forRootAsync(loggerModuleOpts),
    ThrottlerModule.forRootAsync(throttlerModuleOpts),
    BullModule.forRootAsync(bullConfigOpts),
    PrismaModule,
    AuthModule,
    UsersModule,
    ProductsModule,
    CategoriesModule,
    LocationsModule,
    InvitationsModule,
    BrandsModule,
    SuppliersModule,
    QueueModule,
    CacheModule,
    CronModule,
    ImportModule,
    DownloadModule,
    S3Module,
    TransfersModule,
  ],
  controllers: [AppController],
  providers: [AppService, appThrottlerProvider, appValidationProvider],
})
export class AppModule {}
