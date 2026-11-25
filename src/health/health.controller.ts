import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CentralPrismaService } from '../prisma/central-prisma.service';
import { TenantPrismaService } from '../prisma/tenant-prisma.service';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly central: CentralPrismaService,
    private readonly tenant: TenantPrismaService,
  ) {}

  @Get()
  async check() {
    const checks: Record<string, string> = {};

    try {
      await this.central.$queryRaw`SELECT 1`;
      checks.central = 'ok';
    } catch (e) {
      checks.central = `fail: ${(e as Error).message}`;
    }

    // Probe tenant 'dev' kalau ada; kalau tidak, skip
    try {
      const client = await this.tenant.getClient('dev');
      await client.$queryRaw`SELECT 1`;
      checks.tenant_dev = 'ok';
    } catch (e) {
      checks.tenant_dev = `fail: ${(e as Error).message}`;
    }

    const allOk = Object.values(checks).every((v) => v === 'ok');
    return { status: allOk ? 'ok' : 'degraded', checks, timestamp: new Date().toISOString() };
  }
}