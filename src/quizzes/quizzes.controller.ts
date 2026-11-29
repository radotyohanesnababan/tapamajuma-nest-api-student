import { Controller, Get, Post, Body, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { QuizzesService } from './quizzes.service';
import { SubmitQuizDto } from './dto/submit-quiz/submit-quiz.dto';
import { ActiveStudentGuard } from '../common/guards/active-student-guard';

@ApiTags('Quizzes')
@ApiBearerAuth('bearer')
@UseGuards(AuthGuard('jwt'), ActiveStudentGuard)
@Controller('api/quiz')
export class QuizzesController {
  constructor(private readonly quizzesService: QuizzesService) {}

  private getUser(req: Request) {
    return req.user as { sub: number; slug: string };
  }

  @Get('subjects')
  @ApiOperation({ summary: 'List mapel yang punya soal' })
  getSubjects(@Req() req: Request) {
    const u = this.getUser(req);
    return this.quizzesService.getSubjects(u.sub, u.slug);
  }

  @Get('questions')
  @ApiOperation({ summary: 'Ambil 10 soal acak (Anti-leak)' })
  @ApiQuery({ name: 'subject_id', type: Number })
  @ApiQuery({ name: 'type', type: String, required: false })
  getQuestions(
    @Req() req: Request,
    @Query('subject_id') subjectId: number,
    @Query('type') type?: string,
  ) {
    const u = this.getUser(req);
    return this.quizzesService.getQuestions(u.sub, u.slug, Number(subjectId), type);
  }

  @Post('submit')
  @ApiOperation({ summary: 'Submit jawaban & hitung skor' })
  submitQuiz(@Req() req: Request, @Body() dto: SubmitQuizDto) {
    const u = this.getUser(req);
    return this.quizzesService.submitQuiz(u.sub, u.slug, dto);
  }
}