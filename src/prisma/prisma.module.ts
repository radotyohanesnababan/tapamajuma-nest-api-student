// src/prisma/prisma.module.ts
import { Global, Module } from '@nestjs/common';
import { CentralPrismaService } from './central-prisma.service';
import { TenantPrismaService } from './tenant-prisma.service';
import { LaravelCryptService } from '../common/utils/laravel-crypto';

@Global()
@Module({
  providers: [
    CentralPrismaService,
    TenantPrismaService,
    {
      provide: LaravelCryptService,
      useFactory: () => {
        const key = process.env.APP_KEY;
        if (!key) throw new Error('APP_KEY wajib diisi di .env');
        return new LaravelCryptService(key);
      },
    },
  ],
  exports: [CentralPrismaService, TenantPrismaService, LaravelCryptService],
})
export class PrismaModule {}