import { Injectable, NotFoundException } from '@nestjs/common';
import { TenantPrismaService } from '../prisma/tenant-prisma.service';
import { CentralPrismaService } from '../prisma/central-prisma.service';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import * as bcryptjs from 'bcryptjs';
import { UpdateProfileDto } from './dto/update-profile/update-profile.dto';

dayjs.extend(utc);
dayjs.extend(timezone);
const TZ = 'Asia/Jakarta';

@Injectable()
export class DashboardService {
  constructor(
    private readonly tenantPrisma: TenantPrismaService,
    private readonly centralPrisma: CentralPrismaService,
  ) {}

  async getDashboard(userId: number, slug: string) {
    const tenant = await this.tenantPrisma.getClient(slug);

    const user = await tenant.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User tidak ditemukan');

    const activePeriod = await tenant.academicPeriod.findFirst({
      where: { isActive: true },
    });

    const todayStart = dayjs().tz(TZ).startOf('day').toDate();
    const todayEnd = dayjs().tz(TZ).endOf('day').toDate();
    const weekStart = dayjs().tz(TZ).startOf('week').toDate();

    const submittedToday = await tenant.dailyActivity.count({
      where: { userId, createdAt: { gte: todayStart, lte: todayEnd } },
    });

    const submittedThisWeek = await tenant.dailyActivity.count({
      where: { userId, createdAt: { gte: weekStart } },
    });

    const totalActivities = await tenant.dailyActivity.count({ where: { userId } });

    const announcements = await tenant.announcement.findMany({
      where: {
        isActive: true,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        targetRole: { in: ['student', 'all'] },
      },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });

    return {
      user: {
        id: user.id,
        name: user.name,
        level: user.level, // String!
        xp_points: user.xpPoints,
        total_aktivitas: totalActivities,
        needs_password: !user.isPasswordSet,
      },
      stats: {
        submitted_today: submittedToday,
        limit_daily: 3,
        submitted_this_week: submittedThisWeek,
      },
      academic_period: activePeriod?.name || null,
      announcements,
    };
  }

  async getSummary(userId: number, slug: string) {
    const tenant = await this.tenantPrisma.getClient(slug);

    const user = await tenant.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User tidak ditemukan');

    const sevenDaysAgo = dayjs().tz(TZ).subtract(6, 'days').startOf('day').toDate();
    const activities = await tenant.dailyActivity.findMany({
      where: { userId, createdAt: { gte: sevenDaysAgo } },
      select: { score: true, createdAt: true },
    });

    const chartMap = new Map<string, number>();
    for (let i = 6; i >= 0; i--) {
      chartMap.set(dayjs().tz(TZ).subtract(i, 'days').format('YYYY-MM-DD'), 0);
    }
    activities.forEach((a) => {
      if (a.createdAt) {
        const dateStr = dayjs(a.createdAt).tz(TZ).format('YYYY-MM-DD');
        chartMap.set(dateStr, (chartMap.get(dateStr) || 0) + (a.score || 0));
      }
    });
    const chart7Days = Array.from(chartMap.entries()).map(([date, total_score]) => ({
      date,
      total_score,
    }));

    const galleries = await tenant.gallery.findMany({
      where: { userId, isPublished: true },
      orderBy: { createdAt: 'desc' },
      take: 4,
    });

    const recentActivities = await tenant.dailyActivity.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });

    const xp = user.xpPoints;
    let rank = 'Pejuang Belajar';
    if (xp >= 1000) rank = 'Legenda Tapamajuma';
    else if (xp >= 500) rank = 'Pahlawan Belajar';

    const totalGalleries = await tenant.gallery.count({ where: { userId } });

    return {
      total_xp: xp,
      rank,
      total_karya: totalGalleries,
      chart_7_hari: chart7Days,
      karya_highlight: galleries,
      aktivitas_terakhir: recentActivities,
    };
  }

  async updateProfile(userId: number, slug: string, dto: UpdateProfileDto) {
    const tenant = await this.tenantPrisma.getClient(slug);
    
    const user = await tenant.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User tidak ditemukan');

    const data: any = {};
    if (dto.name) data.name = dto.name;
    if (dto.email) data.email = dto.email;
    if (dto.avatar !== undefined) data.avatar = dto.avatar;
    
    if (dto.phone_number) {
      let phone = dto.phone_number.replace(/\D/g, '');
      if (phone.startsWith('0')) phone = '62' + phone.slice(1);
      data.phoneNumber = phone;
    }

    if (dto.password) {
      data.password = await bcryptjs.hash(dto.password, 10);
      data.isPasswordSet = true;
    }

    const updated = await tenant.user.update({
      where: { id: userId },
      data,
    });

    return {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      phone_number: updated.phoneNumber,
      avatar: updated.avatar,
    };
  }

  async getNotifications(userId: number, slug: string) {
    const tenant = await this.tenantPrisma.getClient(slug);

    const globalAnns = await this.centralPrisma.globalAnnouncement.findMany({
      where: {
        isActive: true,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        targetRole: { in: ['student', 'all'] },
      },
      take: 10,
    });

    const tenantAnns = await tenant.announcement.findMany({
      where: {
        isActive: true,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        targetRole: { in: ['student', 'all'] },
      },
      take: 10,
    });

    const feedbacks = await tenant.reflection.findMany({
      where: { userId, NOT: { feedbackTeacher: null } },
      orderBy: { updatedAt: 'desc' },
      take: 10,
    });

    const feeds = [
      ...globalAnns.map(a => ({ type: 'global', ...a })),
      ...tenantAnns.map(a => ({ type: 'school', ...a })),
      ...feedbacks.map(f => ({
        type: 'feedback',
        title: 'Tanggapan Guru',
        content: f.feedbackTeacher,
        createdAt: f.updatedAt,
      })),
    ].sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());

    return feeds.slice(0, 15);
  }
}