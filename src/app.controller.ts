import { Controller, Get, Query } from '@nestjs/common';
import { CentralPrismaService } from './prisma/central-prisma.service';
import { TenantPrismaService } from './prisma/tenant-prisma.service';
import { ApiExcludeController } from '@nestjs/swagger';

@ApiExcludeController()
@Controller()
export class AppController {
  constructor(
    private central: CentralPrismaService,
    private resolver: TenantPrismaService,
  ) {}

  // GET /?school=<slug> → hitung user di DB sekolah tsb
  @Get()
  async smoke(@Query('school') school: string) {
    const tenant = await this.resolver.getClient(school); // 1. resolve slug
    const users = await tenant.user.count();               // 2. query tenant
    return { school, users };
  }
}