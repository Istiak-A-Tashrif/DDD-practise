import {
  Controller,
  Post,
  Get,
  Body,
  HttpCode,
  HttpStatus,
  HttpException,
  Req,
  Param,
  Query,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import {
  LoginDto,
  ActivateAccountDto,
  ResendActivationDto,
  VerifyMfaDto,
  RequestResetDto,
  VerifyResetDto,
  CompleteResetDto,
  RefreshTokenDto,
} from '../dtos/identity-access.dtos';
import {
  LoginWithCredentialsCommand,
  ActivateAccountCommand,
  ResendActivationOtpCommand,
  VerifyMfaChallengeCommand,
  RequestPasswordResetCommand,
  VerifyPasswordResetOtpCommand,
  CompletePasswordResetCommand,
  RefreshAccessTokenCommand,
  EnrollMfaCommand,
  ConfirmMfaEnrollmentCommand,
  DisableMfaCommand,
  RevokeTokenCommand,
  LogoutCommand,
  LogoutAllSessionsCommand,
  ChangePasswordCommand,
  SuspendUserAccountCommand,
  ReinstateUserAccountCommand,
  DeactivateAccountCommand,
  ReactivateAccountCommand,
} from '../../application/commands';
import {
  GetMyAccountQuery,
  GetMySessionsQuery,
  GetMfaStatusQuery,
  ListUsersQuery,
  GetUserAsAdminQuery,
  GetAdminActionLogQuery,
} from '../../application/queries';

@Controller('api/identity')
export class IdentityAccessController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus
  ) {}

  private mapDomainErrorToHttpException(error: any): HttpException {
    if (
      error.code === 'E-LOGIN-RATE-LIMITED' ||
      error.code === 'E-OTP-RATE-LIMITED' ||
      error.code === 'E-RESET-RATE-LIMITED'
    ) {
      return new HttpException({ code: error.code, message: error.message }, HttpStatus.TOO_MANY_REQUESTS);
    }
    if (error.code === 'E-LOGIN-ACCOUNT-LOCKED') {
      return new HttpException({ code: error.code, message: error.message }, 423);
    }
    if (
      [
        'E-LOGIN-ACCOUNT-NOT-ACTIVATED',
        'E-LOGIN-ACCOUNT-DEACTIVATED',
        'E-LOGIN-ACCOUNT-BANNED',
        'E-MFA-INVALID-STATE',
      ].includes(error.code)
    ) {
      return new HttpException({ code: error.code, message: error.message }, HttpStatus.FORBIDDEN);
    }
    if (error.code?.includes('DUPLICATE')) {
      return new HttpException({ code: error.code, message: error.message }, HttpStatus.CONFLICT);
    }
    return new HttpException({ code: error.code, message: error.message }, HttpStatus.BAD_REQUEST);
  }

  private userIdFromReq(req: any): string {
    return req.headers['x-user-id'] ?? req.user?.userId ?? '00000000-0000-4000-8000-000000000001';
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginDto, @Req() req: any) {
    const result = await this.commandBus.execute(
      new LoginWithCredentialsCommand(
        dto.identifier,
        dto.password,
        dto.channel,
        dto.deviceFingerprint,
        dto.rememberMe,
        req.ip
      )
    );
    if (result.isFailure) throw this.mapDomainErrorToHttpException(result.error);
    return result.value;
  }

  @Post('activate')
  @HttpCode(HttpStatus.OK)
  async activateAccount(@Body() dto: ActivateAccountDto, @Req() req: any) {
    const result = await this.commandBus.execute(new ActivateAccountCommand(dto.userId, dto.otpCode, req.ip));
    if (result.isFailure) throw this.mapDomainErrorToHttpException(result.error);
    return { success: true };
  }

  @Post('activate/resend')
  @HttpCode(HttpStatus.ACCEPTED)
  async resendActivation(@Body() dto: ResendActivationDto, @Req() req: any) {
    const result = await this.commandBus.execute(new ResendActivationOtpCommand(dto.userId, req.ip));
    if (result.isFailure) throw this.mapDomainErrorToHttpException(result.error);
    return { success: true };
  }

  @Post('mfa/verify')
  @HttpCode(HttpStatus.OK)
  async verifyMfa(@Body() dto: VerifyMfaDto, @Req() req: any) {
    const result = await this.commandBus.execute(
      new VerifyMfaChallengeCommand(dto.userId, dto.code, dto.channel, dto.deviceFingerprint, dto.rememberMe, req.ip)
    );
    if (result.isFailure) throw this.mapDomainErrorToHttpException(result.error);
    return result.value;
  }

  @Post('mfa/enroll')
  @HttpCode(HttpStatus.OK)
  async enrollMfa(@Body() body: { userId: string }) {
    const result = await this.commandBus.execute(new EnrollMfaCommand(body.userId));
    if (result.isFailure) throw this.mapDomainErrorToHttpException(result.error);
    return result.value;
  }

  @Post('mfa/enroll/confirm')
  @HttpCode(HttpStatus.OK)
  async confirmMfa(@Body() body: { userId: string; code: string; secretRef: string }) {
    const result = await this.commandBus.execute(
      new ConfirmMfaEnrollmentCommand(body.userId, body.code, body.secretRef)
    );
    if (result.isFailure) throw this.mapDomainErrorToHttpException(result.error);
    return result.value;
  }

  @Post('mfa/disable')
  @HttpCode(HttpStatus.OK)
  async disableMfa(@Body() body: { userId: string; password: string }) {
    const result = await this.commandBus.execute(new DisableMfaCommand(body.userId, body.password));
    if (result.isFailure) throw this.mapDomainErrorToHttpException(result.error);
    return { success: true };
  }

  @Get('me/mfa')
  async getMfaStatus(@Req() req: any) {
    return this.queryBus.execute(new GetMfaStatusQuery(this.userIdFromReq(req)));
  }

  @Post('token/refresh')
  @HttpCode(HttpStatus.OK)
  async refreshToken(@Body() dto: RefreshTokenDto) {
    const result = await this.commandBus.execute(new RefreshAccessTokenCommand(dto.refreshToken));
    if (result.isFailure) throw this.mapDomainErrorToHttpException(result.error);
    return result.value;
  }

  @Post('token/revoke')
  @HttpCode(HttpStatus.NO_CONTENT)
  async revokeToken(@Body() body: { refreshToken: string; sessionId: string }) {
    const result = await this.commandBus.execute(new RevokeTokenCommand(body.refreshToken, body.sessionId));
    if (result.isFailure) throw this.mapDomainErrorToHttpException(result.error);
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(@Body() body: { userId: string; sessionId: string }) {
    const result = await this.commandBus.execute(new LogoutCommand(body.userId, body.sessionId));
    if (result.isFailure) throw this.mapDomainErrorToHttpException(result.error);
  }

  @Post('logout-all')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logoutAll(@Body() body: { userId: string }) {
    const result = await this.commandBus.execute(new LogoutAllSessionsCommand(body.userId));
    if (result.isFailure) throw this.mapDomainErrorToHttpException(result.error);
  }

  @Post('password/reset-request')
  @HttpCode(HttpStatus.OK)
  async requestReset(@Body() dto: RequestResetDto, @Req() req: any) {
    const result = await this.commandBus.execute(new RequestPasswordResetCommand(dto.identifier, req.ip));
    if (result.isFailure) throw this.mapDomainErrorToHttpException(result.error);
    return { success: true };
  }

  @Post('password/reset-verify')
  @HttpCode(HttpStatus.OK)
  async verifyReset(@Body() dto: VerifyResetDto, @Req() req: any) {
    const result = await this.commandBus.execute(
      new VerifyPasswordResetOtpCommand(dto.identifier, dto.code, req.ip)
    );
    if (result.isFailure) throw this.mapDomainErrorToHttpException(result.error);
    return result.value;
  }

  @Post('password/reset')
  @HttpCode(HttpStatus.OK)
  async completeReset(@Body() dto: CompleteResetDto, @Req() req: any) {
    const result = await this.commandBus.execute(
      new CompletePasswordResetCommand(dto.identifier, dto.resetToken, dto.newPassword, req.ip)
    );
    if (result.isFailure) throw this.mapDomainErrorToHttpException(result.error);
    return { success: true };
  }

  @Post('password/change')
  @HttpCode(HttpStatus.OK)
  async changePassword(@Body() body: { userId: string; oldPassword: string; newPassword: string }) {
    const result = await this.commandBus.execute(
      new ChangePasswordCommand(body.userId, body.oldPassword, body.newPassword)
    );
    if (result.isFailure) throw this.mapDomainErrorToHttpException(result.error);
    return { success: true };
  }

  @Get('me')
  async getMe(@Req() req: any) {
    return this.queryBus.execute(new GetMyAccountQuery(this.userIdFromReq(req)));
  }

  @Get('me/sessions')
  async getSessions(@Req() req: any) {
    return this.queryBus.execute(new GetMySessionsQuery(this.userIdFromReq(req)));
  }

  @Get('admin/users')
  async listUsers(@Query('search') search: string, @Query('limit') limit: string, @Query('offset') offset: string) {
    return this.queryBus.execute(new ListUsersQuery(search ?? '', parseInt(limit ?? '20', 10), parseInt(offset ?? '0', 10)));
  }

  @Get('admin/users/:id')
  async getUserAsAdmin(@Param('id') id: string, @Req() req: any) {
    return this.queryBus.execute(new GetUserAsAdminQuery(id, this.userIdFromReq(req)));
  }

  @Post('admin/users/:id/suspend')
  async suspendUser(@Param('id') id: string, @Body() body: { reason: string }, @Req() req: any) {
    const result = await this.commandBus.execute(new SuspendUserAccountCommand(id, body.reason, this.userIdFromReq(req)));
    if (result.isFailure) throw this.mapDomainErrorToHttpException(result.error);
    return { success: true };
  }

  @Post('admin/users/:id/reinstate')
  async reinstateUser(@Param('id') id: string, @Req() req: any) {
    const result = await this.commandBus.execute(new ReinstateUserAccountCommand(id, this.userIdFromReq(req)));
    if (result.isFailure) throw this.mapDomainErrorToHttpException(result.error);
    return { success: true };
  }

  @Post('admin/users/:id/deactivate')
  async deactivateUser(@Param('id') id: string) {
    const result = await this.commandBus.execute(new DeactivateAccountCommand(id));
    if (result.isFailure) throw this.mapDomainErrorToHttpException(result.error);
    return { success: true };
  }

  @Post('admin/users/:id/reactivate')
  async reactivateUser(@Param('id') id: string) {
    const result = await this.commandBus.execute(new ReactivateAccountCommand(id, true));
    if (result.isFailure) throw this.mapDomainErrorToHttpException(result.error);
    return { success: true };
  }

  @Get('admin/audit')
  async getAudit(@Query('targetUserId') targetUserId: string) {
    return this.queryBus.execute(new GetAdminActionLogQuery(targetUserId));
  }

  // Legacy paths kept for compatibility
  @Post('resend-activation')
  @HttpCode(HttpStatus.OK)
  async resendActivationLegacy(@Body() dto: ResendActivationDto, @Req() req: any) {
    return this.resendActivation(dto, req);
  }

  @Post('reset-password/request')
  @HttpCode(HttpStatus.OK)
  async requestResetLegacy(@Body() dto: RequestResetDto, @Req() req: any) {
    return this.requestReset(dto, req);
  }

  @Post('reset-password/verify')
  @HttpCode(HttpStatus.OK)
  async verifyResetLegacy(@Body() dto: VerifyResetDto, @Req() req: any) {
    return this.verifyReset(dto, req);
  }

  @Post('reset-password/complete')
  @HttpCode(HttpStatus.OK)
  async completeResetLegacy(@Body() dto: CompleteResetDto, @Req() req: any) {
    return this.completeReset(dto, req);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refreshLegacy(@Body() dto: RefreshTokenDto) {
    return this.refreshToken(dto);
  }
}
