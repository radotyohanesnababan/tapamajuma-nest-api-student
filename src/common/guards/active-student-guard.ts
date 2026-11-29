import { CanActivate, ExecutionContext, Injectable, ForbiddenException } from '@nestjs/common';
import { TenantPrismaService } from '../../prisma/tenant-prisma.service';

@Injectable()
export class ActiveStudentGuard implements CanActivate {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const user = req.user; // didapat dari JwtStrategy

    if (!user || !user.sub || !user.slug) return false;

    const tenant = await this.tenantPrisma.getClient(user.slug);

    // 1. Cari periode akademik yang sedang aktif
    const activePeriod = await tenant.academicPeriod.findFirst({
      where: { isActive: true },
    });

    if (!activePeriod) {
      throw new ForbiddenException('Tidak ada periode akademik aktif di sekolah ini');
    }

    // 2. Cek enrollment siswa
    const enrollment = await tenant.studentEnrollment.findFirst({
      where: {
        userId: user.sub,
        academicPeriodId: activePeriod.id,
        isActive: true,
      },
    });

    if (!enrollment) {
      throw new ForbiddenException('Siswa tidak aktif di periode akademik ini');
    }

    // Simpan data ke request agar bisa dipakai di controller/service tanpa query ulang
    req.academicPeriod = activePeriod;
    req.enrollment = enrollment;

    return true;
  }
}