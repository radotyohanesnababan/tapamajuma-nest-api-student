import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcryptjs from 'bcryptjs';
import { TenantResolverService } from '../prisma/tenant-resolver.service';
import { LoginDto } from './dto/login.dto';
import { JwtPayload } from './jwt.strategy';

@Injectable()
export class AuthService {
  constructor(
    private readonly resolver: TenantResolverService,
    private readonly jwt: JwtService,
  ) {}

  async login(slug: string, dto: LoginDto) {
    const tenant = await this.resolver.getClient(slug);

    const user = await tenant.user.findFirst({
      where: { nisn: dto.nis, role: 'student' },   // nisn (field Prisma), dto.nis (kontrak API)
    });

    if (!user) throw new UnauthorizedException('NIS atau password salah');

    const ok = await bcryptjs.compare(dto.password, user.password);
    if (!ok) throw new UnauthorizedException('NIS atau password salah');

    if (!user.isPasswordSet) return { status: 'SET_PASSWORD_REQUIRED' as const };

    const payload: JwtPayload = { sub: user.id, slug, role: user.role ?? 'student' };
    return {
      status: 'OK' as const,
      token: await this.jwt.signAsync(payload),
      user: this.safeUser(user),
    };
  }

  async me(userId: number, slug: string) {
    const tenant = await this.resolver.getClient(slug);
    const user = await tenant.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException();
    return this.safeUser(user);
  }

  // Whitelist field — password & rememberToken TIDAK PERNAH ikut response.
  // Catatan: model User TIDAK punya avatarColor; level = String (bukan number).
  private safeUser(u: {
    id: number;
    name: string;
    nisn: string | null;
    role: string | null;
    classId: number | null;
    level: string;
    xpPoints: number;
    avatar: string | null;
  }) {
    const { id, name, nisn, role, classId, level, xpPoints, avatar } = u;
    return { id, name, nis: nisn, role, classId, level, xpPoints, avatar };
  }
}