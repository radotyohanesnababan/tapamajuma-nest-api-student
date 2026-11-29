import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class VerifyTokenDto {
  @ApiProperty({ example: 'ABC123' })
  @IsString() @IsNotEmpty()
  token: string;
}

export class StartExamDto {
  @ApiProperty()
  @IsInt()
  exam_id: number;
}

export class UpdateAnswerDto {
  @ApiProperty()
  @IsInt()
  exam_id: number;

  @ApiProperty()
  @IsInt()
  question_id: number;

  @ApiPropertyOptional({ nullable: true }) // Laravel: nullable|string
  @IsOptional() @IsString()
  answer?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsBoolean()
  is_doubtful?: boolean;
}

export class SubmitExamDto {
  @ApiProperty()
  @IsInt()
  exam_id: number;
}