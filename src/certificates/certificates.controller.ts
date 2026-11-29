import { Controller, Get, Param, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { CertificatesService } from './certificates.service';
import { ActiveStudentGuard } from '../common/guards/active-student-guard';

@ApiTags('Certificates')
@ApiBearerAuth('bearer')
@UseGuards(AuthGuard('jwt'), ActiveStudentGuard)
@Controller('api/certificates')
export class CertificatesController {
  constructor(private readonly certificatesService: CertificatesService) {}

  private getUser(req: Request) {
    return req.user as { sub: number; slug: string };
  }

  @Get()
  @ApiOperation({ summary: 'List sertifikat siswa' })
  findAll(@Req() req: Request) {
    const u = this.getUser(req);
    return this.certificatesService.findAll(u.sub, u.slug);
  }

  @Get(':id/download')
  @ApiOperation({ summary: 'Download sertifikat (Presigned URL)' })
  download(@Req() req: Request, @Param('id') id: string) {
    const u = this.getUser(req);
    return this.certificatesService.getDownloadUrl(u.sub, u.slug, Number(id));
  }
}