import { IsEmail, MaxLength } from 'class-validator';

export class RequestVerificationCodeRequestDto {
  @IsEmail()
  @MaxLength(320)
  email!: string;
}
