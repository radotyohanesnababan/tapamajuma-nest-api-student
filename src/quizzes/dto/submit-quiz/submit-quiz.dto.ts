import { Type } from 'class-transformer';
import { IsArray, IsInt, IsNotEmpty, IsNumber, IsString, ValidateNested } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AnswerDto {
  @ApiProperty()
  @IsInt()
  question_id: number;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  selected_option: string;
}

export class SubmitQuizDto {
  @ApiProperty()
  @IsNumber()
  subject_id: number;

  @ApiProperty({ type: [AnswerDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AnswerDto)
  answers: AnswerDto[];
}