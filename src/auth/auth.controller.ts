import { Body, Controller, Get, Headers, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import type { Request } from 'express';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiHeader } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { ActiveStudentGuard } from '../common/guards/active-student-guard';
import { Throttle } from '@nestjs/throttler';

@ApiTags('Auth')
@Controller('api') // <-- Mengikuti blueprint (D1)
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('login')
  @Throttle({default:{limit:5, ttl:60000}}) // <-- Rate limit: 5 request per 10 menit per IP
  @ApiOperation({ summary: 'Login NISN / Email (Public)' })
  @ApiHeader({ name: 'X-Tenant-Slug', required: true, description: 'Slug sekolah' })
  login(@Headers('x-tenant-slug') slug: string, @Body() dto: LoginDto) { // <-- X-Tenant-Slug (D2)
    return this.auth.login(slug, dto);
  }

  @Get('auth/me')
  @UseGuards(AuthGuard('jwt'), ActiveStudentGuard)
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Get Profile' })
  me(@Req() req: Request) {
    const u = req.user as { sub: number; slug: string };
    return this.auth.me(u.sub, u.slug);
  }


  @Post('logout')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Logout (Client-side token discard)' })
  logout() {
    return { message: 'Logout berhasil' };
  }
}