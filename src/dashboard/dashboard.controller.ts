import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { DashboardService } from './dashboard.service';
import { UpdateProfileDto } from './dto/update-profile/update-profile.dto';
import { ActiveStudentGuard } from '../common/guards/active-student-guard';

@ApiTags('Dashboard & Profile')
@ApiBearerAuth('bearer')
@UseGuards(AuthGuard('jwt'), ActiveStudentGuard)
@Controller('api') // Sesuai blueprint
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  private getUser(req: Request) {
    return req.user as { sub: number; slug: string };
  }

  @Get('dashboard')
  @ApiOperation({ summary: 'Statistik hari ini, pengumuman, & profil ringkas' })
  getDashboard(@Req() req: Request) {
    const u = this.getUser(req);
    return this.dashboardService.getDashboard(u.sub, u.slug);
  }

  @Get('summary')
  @ApiOperation({ summary: 'Detail XP, Rank, Chart 7 hari, Karya' })
  getSummary(@Req() req: Request) {
    const u = this.getUser(req);
    return this.dashboardService.getSummary(u.sub, u.slug);
  }

  @Post('user/profile-update')
  @ApiOperation({ summary: 'Update profil siswa' })
  updateProfile(@Req() req: Request, @Body() dto: UpdateProfileDto) {
    const u = this.getUser(req);
    return this.dashboardService.updateProfile(u.sub, u.slug, dto);
  }

  @Get('notifications')
  @ApiOperation({ summary: 'Gabungan feed pengumuman & feedback guru' })
  getNotifications(@Req() req: Request) {
    const u = this.getUser(req);
    return this.dashboardService.getNotifications(u.sub, u.slug);
  }
}