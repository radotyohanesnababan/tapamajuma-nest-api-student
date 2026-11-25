import { Body, Controller, Get, Headers, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import type { Request } from 'express';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  // Slug sekolah dikirim via header oleh mobile di SETIAP request
  @Post('login')
  login(@Headers('x-school-slug') slug: string, @Body() dto: LoginDto) {
    return this.auth.login(slug, dto);
  }

  // Untuk splash screen: token → data user, tanpa hardcode slug lagi
  @Get('me')
  @UseGuards(AuthGuard('jwt'))
  me(@Req() req: Request) {
    const u = req.user as { sub: number; slug: string };
    return this.auth.me(u.sub, u.slug);
  }
}