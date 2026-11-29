import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AiService } from './ai.service';
import { GenerateContentDto } from './dto/generate-content/generate-content.dto';

@ApiTags('AI Generation')
@ApiBearerAuth('bearer')
@UseGuards(AuthGuard('jwt')) // Tidak pakai ActiveStudentGuard agar aman
@Controller('api/generate-content')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post()
  @ApiOperation({ summary: 'Generate teks literasi/numerasi' })
  generate(@Body() dto: GenerateContentDto) {
    return this.aiService.generateContent(dto);
  }
}