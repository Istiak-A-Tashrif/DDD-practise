import { Controller, Post, Body, Put, Get, Req, UseGuards, HttpException, HttpStatus } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { RegisterEmployerRequest, CompleteLevel2Request } from '../../application/validators/requests';
import { RegisterEmployerCommand } from '../../application/commands/register-employer.handler';
import { CompleteEmployerLevel2Command } from '../../application/commands/complete-employer-l2.handler';
import { GetMyEmployerProfileQuery } from '../../application/queries/get-my-profile.handler';
import { RequestEmployerVerificationCommand } from '../../application/commands/request-verification.handler';
import { AuthGuard } from '../../../../building-blocks/presentation/guards/auth.guard';

@Controller('api/employers')
export class EmployerProfileController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus
  ) {}

  @Post('register')
  async register(@Body() request: RegisterEmployerRequest) {
    const result = await this.commandBus.execute(new RegisterEmployerCommand(
      request.companyName,
      request.email,
      request.mobile,
      request.companyIdentifier,
      request.password
    ));

    if (result.isFailure) {
      throw new HttpException(result.error!.message, this.mapErrorCodeToStatus(result.error!.code));
    }

    return { id: result.value };
  }

  @UseGuards(AuthGuard)
  @Get('me')
  async getMyProfile(@Req() req: any) {
    const userId = req.user.id;
    const profile = await this.queryBus.execute(new GetMyEmployerProfileQuery(userId));
    if (!profile) throw new HttpException('Profile not found', HttpStatus.NOT_FOUND);
    return profile;
  }

  @UseGuards(AuthGuard)
  @Put('me/level2')
  async completeLevel2(@Body() request: CompleteLevel2Request, @Req() req: any) {
    const userId = req.user.id;
    const result = await this.commandBus.execute(new CompleteEmployerLevel2Command(
      userId,
      request.website,
      request.industry,
      request.companySize,
      {
        line1: request.address.line1,
        line2: request.address.line2 ?? null,
        city: request.address.city,
        district: request.address.district,
        postcode: request.address.postcode ?? null,
        country: request.address.country
      },
      request.description
    ));

    if (result.isFailure) {
      throw new HttpException(result.error!.message, HttpStatus.BAD_REQUEST);
    }

    return { message: 'Level 2 completed' };
  }

  @UseGuards(AuthGuard)
  @Post('me/verification/request')
  async requestVerification(@Req() req: any) {
    const userId = req.user.id;
    const result = await this.commandBus.execute(new RequestEmployerVerificationCommand(userId));

    if (result.isFailure) {
      throw new HttpException(result.error!.message, HttpStatus.CONFLICT);
    }

    return { message: 'Verification requested' };
  }

  private mapErrorCodeToStatus(code: string): number {
    switch (code) {
      case 'E-REG-DUPLICATE': return HttpStatus.CONFLICT;
      case 'E-REG-INVALID-EMAIL':
      case 'E-REG-INVALID-MOBILE': return HttpStatus.BAD_REQUEST;
      case 'E-REG-PASSWORD-BREACHED': return HttpStatus.UNPROCESSABLE_ENTITY;
      case 'E-REG-RATE-LIMITED': return HttpStatus.TOO_MANY_REQUESTS;
      default: return HttpStatus.INTERNAL_SERVER_ERROR;
    }
  }
}
