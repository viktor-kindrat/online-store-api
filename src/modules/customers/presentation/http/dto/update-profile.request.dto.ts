import { IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

const NAME_PATTERN = /^[\p{L}\s'’-]+$/u;
const PHONE_PATTERN = /^\+?[\d\s()-]{9,}$/;

export class UpdateProfileRequestDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  @Matches(NAME_PATTERN)
  firstName?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  @Matches(NAME_PATTERN)
  lastName?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(30)
  @Matches(PHONE_PATTERN)
  phone?: string;
}
