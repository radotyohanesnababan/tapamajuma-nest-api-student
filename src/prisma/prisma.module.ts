import { Global, Module } from '@nestjs/common';
import { TenantPrismaService } from './tenant-prisma.service';
import { CentralPrismaService } from './central-prisma.service';
import { TenantResolverService } from './tenant-resolver.service';

@Global()
@Module({
  providers: [
    TenantPrismaService,   // koneksi tenant langsung dari .env (dev default)
    CentralPrismaService,  // koneksi DB central dari .env
    TenantResolverService, // koneksi tenant DINAMIS per slug (prod)
  ],
  exports: [TenantPrismaService, CentralPrismaService, TenantResolverService],
})
export class PrismaModule {}