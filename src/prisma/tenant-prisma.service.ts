import {
  Injectable,
  Logger,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';
import { PrismaClient as TenantClient } from '../../generated/tenant';
import { CentralPrismaService } from './central-prisma.service';
import { LaravelCryptService } from '../common/utils/laravel-crypto';

@Injectable()
export class TenantPrismaService implements OnModuleDestroy {
  private readonly logger = new Logger(TenantPrismaService.name);
  private readonly clients = new Map<string, TenantClient>();

  constructor(
    private readonly central: CentralPrismaService,
    private readonly crypt: LaravelCryptService,
  ) {}

  async getClient(slug: string): Promise<TenantClient> {
    if (!slug) {
      throw new ServiceUnavailableException('Header X-Tenant-Slug wajib diisi');
    }

    const cached = this.clients.get(slug);
    if (cached) return cached;

    const school = await this.central.school.findFirst({
      where: { slug, isActive: true },
    });
    if (!school) {
      throw new ServiceUnavailableException(
        `Sekolah '${slug}' tidak ditemukan atau non-aktif`,
      );
    }

    const password = this.resolvePassword(school.dbPassword ?? '', slug);
    const url = this.buildUrl({
      host: school.dbHost,
      port: Number(process.env.TENANT_DB_PORT ?? 3307),
      user: school.dbUser,
      password,
      database: school.dbName,
    });

    const client = new TenantClient({ datasources: { db: { url } } });
    this.clients.set(slug, client);
    this.logger.log(`Tenant client siap: ${slug} → ${school.dbName}`);
    return client;
  }

  async invalidate(slug: string): Promise<void> {
    const c = this.clients.get(slug);
    if (c) {
      await c.$disconnect();
      this.clients.delete(slug);
    }
  }

  async onModuleDestroy(): Promise<void> {
    for (const c of this.clients.values()) await c.$disconnect();
    this.clients.clear();
  }

  // ── private ──────────────────────────────────────────

  private resolvePassword(raw: string, slug: string): string {
    const isProd = process.env.NODE_ENV === 'production';

    // Kosong → dev lokal tanpa password
    if (!raw) {
      if (isProd) {
        throw new ServiceUnavailableException(
          `db_password kosong untuk '${slug}' di production`,
        );
      }
      return '';
    }

    // Ciphertext Laravel → dekripsi
    if (raw.startsWith('eyJ')) {
      try {
        return this.crypt.decrypt(raw);
      } catch (e) {
        throw new ServiceUnavailableException(
          `Gagal dekripsi db_password '${slug}': ${(e as Error).message}`,
        );
      }
    }

    // Plaintext → hanya dev
    if (isProd) {
      throw new ServiceUnavailableException(
        `db_password plaintext untuk '${slug}' di production — tolak`,
      );
    }
    this.logger.warn(`db_password plaintext untuk '${slug}' (mode dev)`);
    return raw;
  }

  private buildUrl(opts: {
    host: string;
    port: number;
    user: string;
    password: string;
    database: string;
  }): string {
    const auth = opts.password
      ? `${opts.user}:${encodeURIComponent(opts.password)}`
      : opts.user;

    // TLS hanya untuk host non-lokal (TiDB prod)
    const isLocal = /^(localhost|127\.0\.0\.1|::1)$/.test(opts.host);
    const sslParam = isLocal ? '' : '&sslaccept=strict';
    const connLimit = `&connection_limit=${process.env.TENANT_DB_CONNECTION_LIMIT ?? 5}`;

    return `mysql://${auth}@${opts.host}:${opts.port}/${opts.database}?${sslParam.slice(1)}${connLimit}`.replace(
      /\?&/,
      '?',
    );
  }
}