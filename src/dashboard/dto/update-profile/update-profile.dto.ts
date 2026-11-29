import { IsOptional, IsString, IsEmail, MinLength } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateProfileDto {
  @ApiPropertyOptional()
  @IsOptional() @IsString()
  name?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsEmail()
  email?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  phone_number?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  avatar?: string;

  @ApiPropertyOptional({ minLength: 6 })
  @IsOptional() @IsString() @MinLength(6)
  password?: string;
}