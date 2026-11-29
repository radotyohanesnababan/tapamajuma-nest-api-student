import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { TenantPrismaService } from '../prisma/tenant-prisma.service';
import dayjs from 'dayjs';

@Injectable()
export class CertificatesService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  // 1. List semua sertifikat milik siswa (Tanpa filter status)
  async findAll(userId: number, slug: string) {
    const tenant = await this.tenantPrisma.getClient(slug);

    const certificates = await tenant.certificate.findMany({
      where: { 
        userId: String(userId) // GOTCHA: String di DB
      },
      orderBy: { createdAt: 'desc' }, // Padanan latest()
    });

    return { data: certificates };
  }

  // 2. Download Sertifikat
  async getDownloadUrl(userId: number, slug: string, certificateId: number) {
    const tenant = await this.tenantPrisma.getClient(slug);

    const cert = await tenant.certificate.findUnique({
      where: { id: certificateId },
    });

    // Laravel: Route Model Binding otomatis 404 jika tidak ada
    if (!cert) throw new NotFoundException('Sertifikat tidak ditemukan');
    
    // Validasi kepemilikan: (int)$certificate->user_id !== (int)Auth::id()
    if (Number(cert.userId) !== Number(userId)) {
      throw new ForbiddenException('Unauthorized');
    }

    // Validasi status
    if (cert.status !== 'released') {
      throw new ForbiddenException('Sertifikat belum tersedia');
    }

    // Validasi PDF Path
    if (!cert.pdfPath) {
      throw new NotFoundException('PDF belum digenerate');
    }

    // MOCK R2/S3 Temporary URL (15 menit)
    const disk = process.env.FILESYSTEM_DISK || 'r2';
    let url = '';

    if (disk === 'r2' || disk === 's3') {
      const expires = dayjs().add(15, 'minute').unix();
      const signature = Buffer.from(`${cert.pdfPath}-${expires}`).toString('base64');
      url = `https://${process.env.R2_BUCKET}.r2.cloudflarestorage.com/${cert.pdfPath}?expires=${expires}&signature=${signature}`;
    } else {
      url = `https://storage.tapamajuma.com/${cert.pdfPath}`;
    }

    return { url };
  }
}