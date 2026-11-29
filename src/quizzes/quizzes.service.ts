import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { TenantPrismaService } from '../prisma/tenant-prisma.service';
import { SubmitQuizDto } from './dto/submit-quiz/submit-quiz.dto';

@Injectable()
export class QuizzesService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  // 1. Ambil Mapel yang punya soal
  async getSubjects(userId: number, slug: string) {
    const tenant = await this.tenantPrisma.getClient(slug);
    
    // Padanan: Subject::whereHas('questions')->orderBy('name')->get()
    return await tenant.subject.findMany({
      where: { questionBanks: { some: {} } },
      orderBy: { name: 'asc' },
    });
  }

  // 2. Ambil Soal (Versi Optimasi Algoritma Laravel)
  async getQuestions(userId: number, slug: string, subjectId: number, type?: string) {
    const tenant = await this.tenantPrisma.getClient(slug);

    const user = await tenant.user.findUnique({ where: { id: userId } });
    if (!user || !user.classId) {
      throw new ForbiddenException('Akun Anda belum masuk ke kelas manapun.');
    }

    const needed = 10;
    const baseWhere: any = {
      subjectId,
      classId: user.classId,
    };
    
    // Di Laravel: ->where('type', $type). 
    // Jika $type null/undefined, Prisma akan mengabaikannya (lebih aman).
    if (type) baseWhere.type = type;

    // Cari batas MIN dan MAX ID
    const bounds = await tenant.questionBank.aggregate({
      where: baseWhere,
      _min: { id: true },
      _max: { id: true },
    });

    if (!bounds._min.id || !bounds._max.id) {
      throw new NotFoundException('Belum ada soal tersedia untuk kategori ini.');
    }

    const minId = bounds._min.id;
    const maxId = bounds._max.id;

    let questions: any[] = [];
    let attempts = 0;

    // Algoritma Pengambilan Soal Laravel
    while (questions.length < needed && attempts < 5) {
      const randomId = Math.floor(Math.random() * (maxId - minId + 1)) + minId;

      const batch = await tenant.questionBank.findMany({
        where: {
          ...baseWhere,
          id: { gte: randomId }, // id >= randomId
        },
        orderBy: { id: 'asc' },
        take: needed - questions.length,
        // makeHidden(['correct_key']) -> Kita select kolom yang aman saja
        select: {
          id: true,
          questionText: true,
          image: true,
          options: true,
          type: true,
          // correct_key TIDAK DIPILIH
        },
      });

      // Merge dan pastikan tidak ada duplikat ID
      questions = [...questions, ...batch];
      const uniqueMap = new Map(questions.map(q => [q.id, q]));
      questions = Array.from(uniqueMap.values());
      
      attempts++;
    }

    if (questions.length === 0) {
      throw new NotFoundException('Belum ada soal tersedia untuk kategori ini.');
    }

    // Parse options (karena di DB bentuknya string JSON)
    return questions.slice(0, needed).map(q => ({
      ...q,
      options: q.options ? JSON.parse(q.options) : [],
    }));
  }

  // 3. Submit Jawaban & Skoring (Persis Laravel)
  async submitQuiz(userId: number, slug: string, dto: SubmitQuizDto) {
    const tenant = await this.tenantPrisma.getClient(slug);

    const questionIds = dto.answers.map(a => a.question_id);

    // Query 1x (whereIn)
    const questions = await tenant.questionBank.findMany({
      where: { id: { in: questionIds } },
      select: { id: true, correctKey: true },
    });

    // Buat Map agar pencarian di RAM cepat
    const qMap = new Map(questions.map(q => [q.id, q.correctKey]));

    let correctCount = 0;
    const totalQuestions = dto.answers.length;

    // Pencocokan di RAM
    for (const ans of dto.answers) {
      if (qMap.get(ans.question_id) === ans.selected_option) {
        correctCount++;
      }
    }

    const score = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

    return {
      score,
      correct: correctCount,
      total: totalQuestions,
      message: score >= 70 ? 'Luar biasa!' : 'Terus berlatih!',
    };
  }
}