import { Controller, Post, Body, HttpCode, HttpStatus, HttpException, Req } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { 
  LoginDto, 
  ActivateAccountDto, 
  ResendActivationDto,
  VerifyMfaDto,
  RequestResetDto,
  VerifyResetDto,
  CompleteResetDto,
  RefreshTokenDto
} from '../dtos/identity-access.dtos';
import { 
  LoginWithCredentialsCommand,
  ActivateAccountCommand,
  ResendActivationOtpCommand,
  VerifyMfaChallengeCommand,
  RequestPasswordResetCommand,
  VerifyPasswordResetOtpCommand,
  CompletePasswordResetCommand,
  RefreshAccessTokenCommand
} from '../../application/commands';

@Controller('api/identity')
export class IdentityAccessController {
  constructor(private readonly commandBus: CommandBus) {}

  private mapDomainErrorToHttpException(error: any): HttpException {
    // Map rate limit and lockout distinct error codes to HTTP 429 / 423
    if (error.code === 'E-LOGIN-RATE-LIMITED' || error.code === 'E-OTP-RATE-LIMITED' || error.code === 'E-RESET-RATE-LIMITED') {
      return new HttpException({ code: error.code, message: error.message }, HttpStatus.TOO_MANY_REQUESTS); // 429
    }
    if (error.code === 'E-LOGIN-ACCOUNT-LOCKED') {
      return new HttpException({ code: error.code, message: error.message }, 423); // 423 Locked
    }
    
    // Map account state distinct error codes to HTTP 403 Forbidden
    if (['E-LOGIN-ACCOUNT-NOT-ACTIVATED', 'E-LOGIN-ACCOUNT-DEACTIVATED', 'E-LOGIN-ACCOUNT-BANNED', 'E-MFA-INVALID-STATE'].includes(error.code)) {
      return new HttpException({ code: error.code, message: error.message }, HttpStatus.FORBIDDEN);
    }
    
    // Standard validation failures to HTTP 400 Bad Request
    return new HttpException({ code: error.code, message: error.message }, HttpStatus.BAD_REQUEST);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginDto, @Req() req: any) {
    const ipAddress = req.ip;
    const command = new LoginWithCredentialsCommand(
      dto.identifier,
      dto.password,
      dto.channel,
      dto.deviceFingerprint,
      dto.rememberMe,
      ipAddress
    );

    const result = await this.commandBus.execute(command);
    if (result.isFailure) {
      throw this.mapDomainErrorToHttpException(result.error);
    }
    return result.value;
  }

  @Post('activate')
  @HttpCode(HttpStatus.OK)
  async activateAccount(@Body() dto: ActivateAccountDto, @Req() req: any) {
    const command = new ActivateAccountCommand(dto.userId, dto.otpCode, req.ip);
    const result = await this.commandBus.execute(command);
    
    if (result.isFailure) {
      throw this.mapDomainErrorToHttpException(result.error);
    }
    return { success: true };
  }

  @Post('resend-activation')
  @HttpCode(HttpStatus.OK)
  async resendActivation(@Body() dto: ResendActivationDto, @Req() req: any) {
    const command = new ResendActivationOtpCommand(dto.userId, req.ip);
    const result = await this.commandBus.execute(command);
    
    if (result.isFailure) {
      throw this.mapDomainErrorToHttpException(result.error);
    }
    return { success: true };
  }

  @Post('mfa/verify')
  @HttpCode(HttpStatus.OK)
  async verifyMfa(@Body() dto: VerifyMfaDto, @Req() req: any) {
    const command = new VerifyMfaChallengeCommand(
      dto.userId,
      dto.code,
      dto.channel,
      dto.deviceFingerprint,
      dto.rememberMe,
      req.ip
    );
    const result = await this.commandBus.execute(command);
    
    if (result.isFailure) {
      throw this.mapDomainErrorToHttpException(result.error);
    }
    return result.value;
  }

  @Post('reset-password/request')
  @HttpCode(HttpStatus.OK)
  async requestReset(@Body() dto: RequestResetDto, @Req() req: any) {
    const command = new RequestPasswordResetCommand(dto.identifier, req.ip);
    const result = await this.commandBus.execute(command);
    
    if (result.isFailure) {
      throw this.mapDomainErrorToHttpException(result.error);
    }
    return { success: true };
  }

  @Post('reset-password/verify')
  @HttpCode(HttpStatus.OK)
  async verifyReset(@Body() dto: VerifyResetDto, @Req() req: any) {
    const command = new VerifyPasswordResetOtpCommand(dto.identifier, dto.code, req.ip);
    const result = await this.commandBus.execute(command);
    
    if (result.isFailure) {
      throw this.mapDomainErrorToHttpException(result.error);
    }
    return result.value; // Returns { ResetToken: string }
  }

  @Post('reset-password/complete')
  @HttpCode(HttpStatus.OK)
  async completeReset(@Body() dto: CompleteResetDto, @Req() req: any) {
    const command = new CompletePasswordResetCommand(dto.identifier, dto.resetToken, dto.newPassword, req.ip);
    const result = await this.commandBus.execute(command);
    
    if (result.isFailure) {
      throw this.mapDomainErrorToHttpException(result.error);
    }
    return { success: true };
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refreshToken(@Body() dto: RefreshTokenDto) {
    const command = new RefreshAccessTokenCommand(dto.refreshToken);
    const result = await this.commandBus.execute(command);
    
    if (result.isFailure) {
      throw this.mapDomainErrorToHttpException(result.error);
    }
    return result.value;
  }
}
