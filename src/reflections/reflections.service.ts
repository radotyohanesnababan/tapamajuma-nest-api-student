import { Injectable, NotFoundException } from '@nestjs/common';
import { TenantPrismaService } from '../prisma/tenant-prisma.service';
import { CreateReflectionDto, PeerFeedbackDto } from './dto/reflection/reflection.dto';
import dayjs from 'dayjs';

@Injectable()
export class ReflectionsService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  async create(userId: number, slug: string, dto: CreateReflectionDto) {
    const tenant = await this.tenantPrisma.getClient(slug);

    const category = dto.category === 'weekly' ? 'mingguan' : dto.category;

    const reflection = await tenant.reflection.create({
      data: {
        userId,
        category: category as any,
        content: dto.content,
        improvements: dto.improvements,
        targets: dto.targets,
      },
    });

    return {
      message: 'Refleksi mingguan berhasil disimpan',
      data: reflection,
    };
  }

  async getPeerFeed(userId: number, slug: string, perPage: number = 10, page: number = 1) {
    const tenant = await this.tenantPrisma.getClient(slug);
    const user = await tenant.user.findUnique({ where: { id: userId } });

    if (!user) {
      return { data: [], current_page: 1, last_page: 1, total: 0, per_page: perPage };
    }

    const skip = (page - 1) * perPage;

    // Filter persis seperti Laravel
    const whereCondition = {
      category: 'mingguan' as any,
      improvements: { not: null },
      user: {
        classId: user.classId,
        id: { not: userId }, // id != auth.id
      },
    };

    // Jalankan query data & count secara paralel
    const [reflections, total] = await Promise.all([
      tenant.reflection.findMany({
        where: whereCondition,
        select: {
          id: true,
          userId: true,
          improvements: true,
          peerFeedback: true,
          createdAt: true,
          user: { select: { id: true, name: true, classId: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: perPage,
      }),
      tenant.reflection.count({ where: whereCondition }),
    ]);

    const lastPage = Math.ceil(total / perPage);

    // Parse peer_feedback LongText JSON
    const formattedData = reflections.map((r) => ({
      ...r,
      peer_feedback: r.peerFeedback ? JSON.parse(r.peerFeedback) : [],
    }));

    return {
      data: formattedData,
      current_page: page,
      last_page: lastPage,
      total: total,
      per_page: perPage,
    };
  }

  async addPeerFeedback(userId: number, slug: string, reflectionId: number, dto: PeerFeedbackDto) {
    const tenant = await this.tenantPrisma.getClient(slug);

    const reflection = await tenant.reflection.findUnique({
      where: { id: reflectionId },
    });
    if (!reflection) throw new NotFoundException('Refleksi tidak ditemukan');

    const user = await tenant.user.findUnique({ where: { id: userId } });
    
    let feedbacks: any[] = [];
    if (reflection.peerFeedback) {
      try { feedbacks = JSON.parse(reflection.peerFeedback); } catch (e) {}
    }

    // Format Laravel: Object, bukan Array
    feedbacks.push({
      user_name: user?.name || 'Anonim',
      comment: dto.comment,
      created_at: dayjs().format('YYYY-MM-DD HH:mm:ss'), // Padanan toDateTimeString()
    });

    await tenant.reflection.update({
      where: { id: reflectionId },
      data: { peerFeedback: JSON.stringify(feedbacks) },
    });

    return { message: 'Dukungan berhasil dikirim!' };
  }
}