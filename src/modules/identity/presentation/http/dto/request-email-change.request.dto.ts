import { IsEmail, MaxLength } from 'class-validator';

export class RequestEmailChangeRequestDto {
  @IsEmail()
  @MaxLength(320)
  newEmail!: string;
}
