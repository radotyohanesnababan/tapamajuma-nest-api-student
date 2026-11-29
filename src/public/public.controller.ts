import { Controller, Get, Headers, Param } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PublicService } from './public.service';

@ApiTags('Public')
@Controller('api/public')
export class PublicController {
  constructor(private readonly publicService: PublicService) {}

  @Get('classes')
  @ApiOperation({ summary: 'List kelas untuk onboarding' })
  @ApiHeader({ name: 'X-Tenant-Slug', required: true })
  getClasses(@Headers('x-tenant-slug') slug: string) {
    return this.publicService.getClasses(slug);
  }

  @Get('gallery/:token')
  @ApiOperation({ summary: 'Lihat galeri publik via share token' })
  @ApiHeader({ name: 'X-Tenant-Slug', required: true })
  getGallery(
    @Headers('x-tenant-slug') slug: string,
    @Param('token') token: string,
  ) {
    return this.publicService.getGalleryByToken(slug, token);
  }
}