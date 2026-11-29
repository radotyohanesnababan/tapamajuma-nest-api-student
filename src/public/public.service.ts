import { Injectable, NotFoundException } from '@nestjs/common';
import { TenantPrismaService } from '../prisma/tenant-prisma.service';

@Injectable()
export class PublicService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  // Persis Laravel: ClassName::select('id', 'name')->orderBy('name')->get()
  async getClasses(slug: string) {
    const tenant = await this.tenantPrisma.getClient(slug);
    
    return await tenant.className.findMany({
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });
  }

  async getGalleryByToken(slug: string, token: string) {
    const tenant = await this.tenantPrisma.getClient(slug);
    
    const gallery = await tenant.gallery.findFirst({
      where: { shareToken: token, isPublished: true },
      include: { user: { select: { name: true } }, subject: true },
    });

    if (!gallery) throw new NotFoundException('Galeri tidak ditemukan atau belum dipublikasikan');
    return gallery;
  }
}