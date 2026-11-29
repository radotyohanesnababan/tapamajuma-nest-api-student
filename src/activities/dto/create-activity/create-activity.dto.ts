import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export enum ApiActivityType {
  LITERACY = 'literacy',
  NUMERACY = 'numeracy',
  TKA = 'tka',
}

export class CreateActivityDto {
  @ApiProperty({ enum: ApiActivityType })
  @IsEnum(ApiActivityType)
  type: ApiActivityType;

  @ApiProperty({ description: 'Tingkat keyakinan 1-5' })
  @Type(() => Number)
  @IsInt() @Min(1) @Max(5)
  confidence_level: number;

  @ApiProperty()
  @IsString()
  journal: string; // Di Laravel 'required|string'

  @ApiPropertyOptional({ description: 'Wajib untuk numeracy/tka' })
  @IsOptional() @IsString()
  subject?: string;

  @ApiPropertyOptional({ description: 'Wajib untuk numeracy/tka' })
  @Type(() => Number)
  @IsOptional() @IsInt()
  score?: number;

  @ApiPropertyOptional({ description: 'Wajib untuk literacy' })
  @IsOptional() @IsString()
  reading_content?: string;
}