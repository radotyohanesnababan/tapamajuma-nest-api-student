import { IsNotEmpty, IsString } from 'class-validator';

// DTO body POST /auth/login — validasi otomatis oleh ValidationPipe
export class LoginDto {
  @IsString() @IsNotEmpty() nis: string;
  @IsString() @IsNotEmpty() password: string;
}