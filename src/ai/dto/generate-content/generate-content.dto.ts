import { IsEnum, IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export enum AiType {
  LITERACY = 'literacy',
  NUMERACY = 'numeracy',
}

export class GenerateContentDto {
  @ApiProperty({ example: 'Matematika' })
  @IsString() @IsNotEmpty()
  subject: string; // Ubah dari 'topic' menjadi 'subject'

  @ApiProperty({ enum: AiType })
  @IsEnum(AiType)
  type: AiType;
}