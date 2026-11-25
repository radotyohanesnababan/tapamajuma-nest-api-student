import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({ example: '0084526541', description: 'NISN 10 digit atau Email' })
  @IsString() @IsNotEmpty() 
  login: string;

  @ApiProperty({ example: 'password' })
  @IsString() @IsNotEmpty() 
  password: string;
}