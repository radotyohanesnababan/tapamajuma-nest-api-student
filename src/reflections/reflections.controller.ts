import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { ReflectionsService } from './reflections.service';
import { CreateReflectionDto, PeerFeedbackDto } from './dto/reflection/reflection.dto';
import { ActiveStudentGuard } from '../common/guards/active-student-guard';

@ApiTags('Reflections')
@ApiBearerAuth('bearer')
@UseGuards(AuthGuard('jwt'), ActiveStudentGuard)
@Controller('api/reflections')
export class ReflectionsController {
  constructor(private readonly reflectionsService: ReflectionsService) {}

  private getUser(req: Request) {
    return req.user as { sub: number; slug: string };
  }

  @Post()
  @ApiOperation({ summary: 'Simpan Refleksi Mingguan' })
  create(@Req() req: Request, @Body() dto: CreateReflectionDto) {
    const u = this.getUser(req);
    return this.reflectionsService.create(u.sub, u.slug, dto);
  }

  @Get('peer-feed')
  @ApiOperation({ summary: 'Feed refleksi teman sekelas (Paginated)' })
  @ApiQuery({ name: 'per_page', required: false, description: 'Default: 10' })
  @ApiQuery({ name: 'page', required: false, description: 'Default: 1' })
  getPeerFeed(
    @Req() req: Request,
    @Query('per_page') perPage?: string,
    @Query('page') page?: string,
  ) {
    const u = this.getUser(req);
    return this.reflectionsService.getPeerFeed(
      u.sub, 
      u.slug, 
      Number(perPage) || 10, 
      Number(page) || 1
    );
  }

  @Post(':id/peer-feedback')
  @ApiOperation({ summary: 'Beri komentar positif (Dukungan)' })
  addPeerFeedback(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto: PeerFeedbackDto,
  ) {
    const u = this.getUser(req);
    return this.reflectionsService.addPeerFeedback(u.sub, u.slug, Number(id), dto);
  }
}