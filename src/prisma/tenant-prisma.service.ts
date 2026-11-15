import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '../../generated/tenant';

@Injectable()
export class TenantPrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit()   { await this.$connect(); }
  async onModuleDestroy(){ await this.$disconnect(); }
}