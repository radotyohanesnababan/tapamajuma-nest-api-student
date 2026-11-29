import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { TenantPrismaService } from '../prisma/tenant-prisma.service';
import { CreateActivityDto } from './dto/create-activity/create-activity.dto';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import { Prisma } from '../../generated/tenant';

dayjs.extend(utc);
dayjs.extend(timezone);
const TZ = 'Asia/Jakarta';

@Injectable()
export class ActivitiesService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  async getTodayStatus(userId: number, slug: string) {
    const tenant = await this.tenantPrisma.getClient(slug);
    
    const todayStart = dayjs().tz(TZ).startOf('day').toDate();
    const todayEnd = dayjs().tz(TZ).endOf('day').toDate();

    const count = await tenant.dailyActivity.count({
      where: { userId, createdAt: { gte: todayStart, lte: todayEnd } },
    });

    return {
      already_submitted: count >= 3,
      submitted_today: count,
      limit: 3,
      remaining: Math.max(0, 3 - count),
      server_date: dayjs().tz(TZ).format('YYYY-MM-DD HH:mm:ss'),
    };
  }

async create(userId: number, slug: string, dto: CreateActivityDto, audioPath?: string) {
    const tenant = await this.tenantPrisma.getClient(slug);
    const todayStr = dayjs().tz(TZ).format('YYYY-MM-DD');

    // 🎯 LOGIKA DEFAULT VALUE (Persis seperti Laravel)
    const finalSubject = dto.subject ?? 'Umum';
    const finalScore = dto.score ?? 100;
    const finalReadingContent = dto.reading_content ?? null;

    // Kita gunakan Transaksi Interaktif Prisma
    return await tenant.$transaction(async (prisma) => {
      // 1. PESSIMISTIC LOCK
      const lockResult: any[] = await prisma.$queryRaw`
        SELECT COUNT(*) as total FROM daily_activities 
        WHERE user_id = ${userId} AND DATE(CONVERT_TZ(created_at, '+00:00', '+07:00')) = ${todayStr}
        FOR UPDATE
      `;
      
      const count = Number(lockResult[0].total);
      if (count >= 3) {
        throw new BadRequestException('Anda sudah mencapai batas 3 kegiatan hari ini');
      }

      // 2. Cari periode akademik aktif
      const activePeriod = await prisma.academicPeriod.findFirst({
        where: { isActive: true },
      });

      // 3. Simpan Aktivitas
      const activity = await prisma.dailyActivity.create({
        data: {
          userId,
          type: dto.type as any,
          confidenceLevel: dto.confidence_level,
          journal: dto.journal,
          subject: finalSubject, // Pakai default 'Umum'
          score: finalScore,     // Pakai default 100
          readingContent: finalReadingContent,
          audioPath,
          academicPeriodId: activePeriod?.id,
        },
      });

      // 4. Hitung XP (Hanya jika ada score)
      let earnedXp = 0;
      if (dto.score !== undefined) {
        earnedXp = this.calculateXp(dto.score, dto.confidence_level);
        
        // Update User XP & Level
        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (!user) throw new NotFoundException('User tidak ditemukan');

        const newXp = user.xpPoints + earnedXp;
        const newLevel = Math.floor(newXp / 100) + 1;

        await prisma.user.update({
          where: { id: userId },
          data: {
            xpPoints: newXp,
            level: String(newLevel), // GOTCHA: Level di DB adalah String!
          },
        });

        // Catat ke XP Log
        await prisma.xpLog.create({
          data: {
            userId,
            xp: earnedXp,
            source: 'daily_activity',
            sourceId: activity.id,
            academicPeriodId: activePeriod?.id,
          },
        });
      }

      return {
        activity,
        earned_xp: earnedXp,
      };
    });
  }

  async findAll(userId: number, slug: string) {
    const tenant = await this.tenantPrisma.getClient(slug);
    
    const total = await tenant.dailyActivity.count({ where: { userId } });
    const recent = await tenant.dailyActivity.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 7,
    });

    return { total, recent };
  }

  // Rumus XP sesuai Blueprint
  private calculateXp(score: number, confidence: number): number {
    let multiplier = 1.0;
    if (confidence === 1 || confidence === 2) multiplier = 0.8;
    else if (confidence === 4) multiplier = 1.2;
    else if (confidence === 5) multiplier = 1.5;

    let baseXp = score; // Asumsi base XP = skor
    if (score < 60) baseXp = score * 0.8; // Penalti jika skor di bawah 60

    return Math.floor(baseXp * multiplier);
  }
}