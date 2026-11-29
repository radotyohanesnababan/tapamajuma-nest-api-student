import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { CbtService } from './cbt.service';
import { VerifyTokenDto, StartExamDto, UpdateAnswerDto, SubmitExamDto } from './dto/cbt/cbt.dto';
import { ActiveStudentGuard } from '../common/guards/active-student-guard';

@ApiTags('CBT')
@ApiBearerAuth('bearer')
@UseGuards(AuthGuard('jwt'), ActiveStudentGuard) 
@Controller('api/cbt')
export class CbtController {
  constructor(private readonly cbtService: CbtService) {}

  private getUser(req: Request) {
    return req.user as { sub: number; slug: string };
  }

  @Post('verify-token-only')
  @ApiOperation({ summary: 'Cek validitas token ujian' })
  verifyToken(@Req() req: Request, @Body() dto: VerifyTokenDto) {
    const u = this.getUser(req);
    return this.cbtService.verifyToken(u.sub, u.slug, dto);
  }

  @Post('start')
  @ApiOperation({ summary: 'Mulai ujian (Shuffle soal)' })
  startExam(@Req() req: Request, @Body() dto: StartExamDto) {
    const u = this.getUser(req);
    return this.cbtService.startExam(u.sub, u.slug, dto.exam_id);
  }

  @Post('update-answer')
  @ApiOperation({ summary: 'Simpan jawaban real-time' })
  updateAnswer(@Req() req: Request, @Body() dto: UpdateAnswerDto) {
    const u = this.getUser(req);
    return this.cbtService.updateAnswer(u.sub, u.slug, dto);
  }

  @Post('submit')
  @ApiOperation({ summary: 'Submit ujian & hapus sesi' })
  submitExam(@Req() req: Request, @Body() dto: SubmitExamDto) {
    const u = this.getUser(req);
    return this.cbtService.submitExam(u.sub, u.slug, dto.exam_id);
  }
}