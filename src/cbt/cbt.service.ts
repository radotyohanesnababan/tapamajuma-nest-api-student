import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { TenantPrismaService } from '../prisma/tenant-prisma.service';
import { VerifyTokenDto, UpdateAnswerDto } from './dto/cbt/cbt.dto';
import dayjs from 'dayjs';
import { Prisma } from '../../generated/tenant';

@Injectable()
export class CbtService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  // 1. Verifikasi Token
  async verifyToken(userId: number, slug: string, dto: VerifyTokenDto) {
    const tenant = await this.tenantPrisma.getClient(slug);

    const exam = await tenant.exam.findFirst({
      where: {
        token: dto.token.toUpperCase(),
        status: 'active',
      },
      include: { subjects: true },
    });

    if (!exam) {
      throw new ForbiddenException('Token tidak ditemukan atau ujian belum dimulai.');
    }

    const questionIds = (exam.questionIds as number[]) || [];

    return {
      status: 'success',
      exam: {
        id: exam.id,
        title: exam.title,
        subject: exam.subjects?.name,
        duration: exam.durationMinutes,
        total_questions: questionIds.length,
      },
    };
  }

  // 2. Start Ujian
  async startExam(userId: number, slug: string, examId: number) {
    const tenant = await this.tenantPrisma.getClient(slug);

    const exam = await tenant.exam.findUnique({
      where: { id: examId },
      include: { subjects: true },
    });
    if (!exam) throw new NotFoundException('Ujian tidak ditemukan');

    let session = await tenant.examSession.findFirst({
      where: { userId, examId },
    });

    if (!session) {
      const fixedIds = (exam.questionIds as number[]) || [];
      
      // Shuffle (Fisher-Yates)
      const shuffledIds = [...fixedIds];
      for (let i = shuffledIds.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffledIds[i], shuffledIds[j]] = [shuffledIds[j], shuffledIds[i]];
      }

      session = await tenant.examSession.create({
        data: {
          userId,
          examId,
          questionOrder: shuffledIds,
          studentAnswers: {}, // Array kosong
          startedAt: new Date(),
        },
      });
    }

    const questionOrder = session.questionOrder as number[];
    
    // Ambil soal, pastikan tidak ada correct_key
    const questions = await tenant.questionBank.findMany({
      where: { id: { in: questionOrder } },
      select: {
        id: true,
        questionText: true,
        image: true,
        options: true,
        type: true,
      },
    });

    // Susun ulang urutan sesuai questionOrder
    const orderedQuestions = questionOrder.map(id => {
      const q = questions.find(x => x.id === id);
      return q ? { ...q, options: q.options ? JSON.parse(q.options) : [] } : null;
    }).filter(Boolean);

    return {
      status: 'success',
      exam_info: {
        title: exam.title,
        duration: exam.durationMinutes,
        subject: exam.subjects?.name,
        total_questions: questionOrder.length,
      },
      session_data: {
        started_at: session.startedAt,
        current_answers: session.studentAnswers || {},
      },
      questions: orderedQuestions,
    };
  }

  // 3. Update Jawaban
  async updateAnswer(userId: number, slug: string, dto: UpdateAnswerDto) {
    const tenant = await this.tenantPrisma.getClient(slug);

    const session = await tenant.examSession.findFirst({
      where: { userId, examId: dto.exam_id },
    });
    if (!session) throw new NotFoundException('Sesi ujian tidak ditemukan');

    const exam = await tenant.exam.findUnique({ where: { id: dto.exam_id } });
    if (!exam) throw new NotFoundException('Ujian tidak ditemukan');

    // Proteksi Waktu
    const endTime = dayjs(session.startedAt).add(exam.durationMinutes, 'minute');
    if (dayjs().isAfter(endTime)) {
      throw new ForbiddenException('Waktu habis!');
    }

    const currentAnswers = (session.studentAnswers as Record<string, any>) || {};
    
    // Update atau tambah jawaban baru
    currentAnswers[dto.question_id] = {
      selected: dto.answer || null,
      is_doubtful: dto.is_doubtful || false,
    };

    await tenant.examSession.update({
      where: { id: session.id },
      data: { studentAnswers: currentAnswers },
    });

    return { status: 'saved' };
  }

  // 4. Submit Ujian
  async submitExam(userId: number, slug: string, examId: number) {
    const tenant = await this.tenantPrisma.getClient(slug);

    const session = await tenant.examSession.findFirst({
      where: { userId, examId },
    });
    if (!session) throw new NotFoundException('Sesi ujian tidak ditemukan');

    const studentAnswers = (session.studentAnswers as Record<string, any>) || {};
    const questionOrder = session.questionOrder as number[];

    const questions = await tenant.questionBank.findMany({
      where: { id: { in: questionOrder } },
      select: { id: true, correctKey: true },
    });

    // Map untuk pencarian cepat
    const qMap = new Map(questions.map(q => [q.id, q.correctKey]));

    let correctCount = 0;
    for (const qId of questionOrder) {
      const userAns = studentAnswers[qId]?.selected;
      const dbAns = qMap.get(qId);

      // Bandingkan case-insensitive (strtoupper)
      if (userAns && dbAns && userAns.toUpperCase() === dbAns.toUpperCase()) {
        correctCount++;
      }
    }

    const total = questionOrder.length;
    const score = total > 0 ? (correctCount / total) * 100 : 0;
    const roundedScore = Math.round(score * 100) / 100; // round($score, 2)

    // Simpan ke exam_results
    await tenant.examResult.create({
      data: {
        userId,
        examId,
        totalQuestions: total,
        correctAnswers: correctCount,
        wrongAnswers: total - correctCount,
        score: new Prisma.Decimal(roundedScore),
      },
    });

    // Hapus sesi agar tidak bisa diulang
    await tenant.examSession.delete({
      where: { id: session.id },
    });

    return {
      status: 'success',
      score: roundedScore,
      correct: correctCount,
      total: total,
    };
  }
}