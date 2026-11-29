import { 
  Body, Controller, Get, Post, Req, UploadedFile, UseGuards, UseInterceptors 
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { ActivitiesService } from './activities.service';
import { CreateActivityDto } from './dto/create-activity/create-activity.dto';
import { ActiveStudentGuard } from '../common/guards/active-student-guard';

@ApiTags('Activities')
@ApiBearerAuth('bearer')
@UseGuards(AuthGuard('jwt'), ActiveStudentGuard)
@Controller('api/activities')
export class ActivitiesController {
  constructor(private readonly activitiesService: ActivitiesService) {}

  private getUser(req: Request) {
    return req.user as { sub: number; slug: string };
  }

  @Get('today-status')
  @ApiOperation({ summary: 'Cek sisa kuota hari ini' })
  getTodayStatus(@Req() req: Request) {
    const u = this.getUser(req);
    return this.activitiesService.getTodayStatus(u.sub, u.slug);
  }

  @Post()
  @ApiOperation({ summary: 'Simpan aktivitas (Maks 3/hari)' })
  @ApiConsumes('multipart/form-data') // Agar Swagger bisa upload file
  @UseInterceptors(FileInterceptor('audio_file', {
    limits: { fileSize: 5 * 1024 * 1024 }, // Max 5MB
  }))
  create(
    @Req() req: Request,
    @Body() dto: CreateActivityDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    const u = this.getUser(req);
    // Simulasi path file (Nanti di produksi bisa diupload ke R2/S3)
    const audioPath = file ? `/uploads/audio/${file.filename}` : undefined;
    return this.activitiesService.create(u.sub, u.slug, dto, audioPath);
  }

  @Get()
  @ApiOperation({ summary: 'List aktivitas & total' })
  findAll(@Req() req: Request) {
    const u = this.getUser(req);
    return this.activitiesService.findAll(u.sub, u.slug);
  }
}