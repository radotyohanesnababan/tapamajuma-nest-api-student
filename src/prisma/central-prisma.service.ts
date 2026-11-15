
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '../../generated/central';

@Injectable()
export class CentralPrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit()   { await this.$connect(); }
  async onModuleDestroy(){ await this.$disconnect(); }
}