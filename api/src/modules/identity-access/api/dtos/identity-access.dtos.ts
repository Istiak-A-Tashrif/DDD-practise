import { IsString, IsNotEmpty, IsEmail, IsOptional, IsBoolean, MinLength } from 'class-validator';

export class LoginDto {
  @IsString()
  @IsNotEmpty()
  identifier!: string;

  @IsString()
  @IsNotEmpty()
  password!: string;

  @IsString()
  @IsNotEmpty()
  channel!: string;

  @IsString()
  @IsNotEmpty()
  deviceFingerprint!: string;

  @IsBoolean()
  @IsOptional()
  rememberMe?: boolean;
}

export class ActivateAccountDto {
  @IsString()
  @IsNotEmpty()
  userId!: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  otpCode!: string;
}

export class ResendActivationDto {
  @IsString()
  @IsNotEmpty()
  userId!: string;
}

export class VerifyMfaDto {
  @IsString()
  @IsNotEmpty()
  userId!: string;

  @IsString()
  @IsNotEmpty()
  code!: string;

  @IsString()
  @IsNotEmpty()
  channel!: string;

  @IsString()
  @IsNotEmpty()
  deviceFingerprint!: string;

  @IsBoolean()
  @IsOptional()
  rememberMe?: boolean;
}

export class RequestResetDto {
  @IsString()
  @IsNotEmpty()
  identifier!: string;
}

export class VerifyResetDto {
  @IsString()
  @IsNotEmpty()
  identifier!: string;

  @IsString()
  @IsNotEmpty()
  code!: string;
}

export class CompleteResetDto {
  @IsString()
  @IsNotEmpty()
  identifier!: string;

  @IsString()
  @IsNotEmpty()
  resetToken!: string;

  @IsString()
  @IsNotEmpty()
  newPassword!: string;
}

export class RefreshTokenDto {
  @IsString()
  @IsNotEmpty()
  refreshToken!: string;
}
