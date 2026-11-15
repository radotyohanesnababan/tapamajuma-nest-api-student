import { Controller, Get, Query } from '@nestjs/common';
import { CentralPrismaService } from './prisma/central-prisma.service';
import { TenantResolverService } from './prisma/tenant-resolver.service';

@Controller()
export class AppController {
  constructor(
    private central: CentralPrismaService,
    private resolver: TenantResolverService,
  ) {}

  // GET /?school=<slug> → hitung user di DB sekolah tsb
  @Get()
  async smoke(@Query('school') school: string) {
    const tenant = await this.resolver.getClient(school); // 1. resolve slug
    const users = await tenant.user.count();               // 2. query tenant
    return { school, users };
  }
}