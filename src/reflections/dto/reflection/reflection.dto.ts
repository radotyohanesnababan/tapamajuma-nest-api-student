import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum ReflectionCategory {
  HARIAN = 'harian',
  MINGGUAN = 'mingguan',
  WEEKLY = 'weekly', // Laravel menerima 'weekly' dan mengubahnya jadi 'mingguan'
}

export class CreateReflectionDto {
  @ApiProperty({ enum: ReflectionCategory })
  @IsEnum(ReflectionCategory)
  category: ReflectionCategory;

  @ApiProperty()
  @IsString() @IsNotEmpty()
  content: string;

  @ApiProperty() // Di Laravel: required|string
  @IsString() @IsNotEmpty()
  improvements: string;

  @ApiProperty() // Di Laravel: required|string
  @IsString() @IsNotEmpty()
  targets: string;

  @ApiPropertyOptional()
  @IsOptional() @IsInt()
  activity_id?: number;
}

export class PeerFeedbackDto {
  @ApiProperty()
  @IsString() @IsNotEmpty()
  comment: string;
}