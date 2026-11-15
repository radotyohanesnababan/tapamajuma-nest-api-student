import {
  Injectable, Logger, NotFoundException, OnModuleDestroy,
} from '@nestjs/common';
import { PrismaClient as TenantClient } from '../../generated/tenant';
import { CentralPrismaService } from './central-prisma.service';

@Injectable()
export class TenantResolverService implements OnModuleDestroy {
  private readonly logger = new Logger(TenantResolverService.name);
  // cache koneksi per slug: sekolah yang sama tidak buka koneksi baru terus
  private readonly clients = new Map<string, TenantClient>();

  constructor(private readonly central: CentralPrismaService) {}


  async getClient(slug: string): Promise<TenantClient> {
    // tolak lebih awal kalau slug kosong
    if (!slug) throw new NotFoundException('Slug sekolah tidak dikirim');

    // cek central setiap request (murah) — sekolah nonaktif langsung tertolak
    const school = await this.central.school.findUnique({ where: { slug } });
    if (!school || !school.isActive) {
      throw new NotFoundException(`Sekolah '${slug}' tidak ditemukan / nonaktif`);
    }

    // koneksi belum ada? buat, simpan di cache, lalu pakai
    let client = this.clients.get(slug);
    if (!client) {
      client = new TenantClient({
        datasources: { db: { url: this.buildUrl(school) } },
      });
      await client.$connect();
      this.clients.set(slug, client);
      this.logger.log(`Koneksi tenant dibuka: ${slug} -> ${school.dbName}`);
    }
    return client;
  }

  // rakit URL koneksi dari data di tabel schools
  private buildUrl(school: {
  dbHost: string; dbName: string; dbUser: string; dbPassword: string;
}): string {
  const password = encodeURIComponent(this.decryptTenantPassword(school.dbPassword));
  const isTiDB = school.dbHost.includes('tidbcloud.com');

  // host boleh membawa port eksplisit: "localhost:3307"
  const [host, hostPort] = school.dbHost.split(':');
  const port = isTiDB ? 4000 : (hostPort ? Number(hostPort) : 3307);

  return `mysql://${encodeURIComponent(school.dbUser)}:${password}`
       + `@${host}:${port}/${school.dbName}`;
}

  // db_password di central terenkripsi (audit: 2 varian Laravel Crypt).
  // SEMENTARA: plaintext lolos (buat dev lokal), terenkripsi ditolak.
  private decryptTenantPassword(value: string): string {
    if (!value.startsWith('eyJ')) return value;
    throw new Error('Password terenkripsi — dekriptor belum diimplementasi');
  }

  // saat app mati, tutup semua koneksi tenant yang tercache
  async onModuleDestroy() {
    for (const [slug, client] of this.clients) {
      await client.$disconnect();
      this.logger.log(`Koneksi tenant ditutup: ${slug}`);
    }
  }
}