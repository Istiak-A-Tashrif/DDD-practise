import { Controller, Post, Get, Put, Delete, Body, Res, HttpStatus, Req, Param } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { Response } from 'express';
import { RegisterJobSeekerCommand } from '../application/use-cases/commands/register-job-seeker.command';
import { AddEducationEntryCommand } from '../application/use-cases/commands/add-education-entry.command';
import {
  GetMyProfileQuery,
  GetProfileCompletenessQuery,
  GetResumeParseStatusQuery,
  GetEditHistoryQuery,
  GetPublicProfileQuery,
} from '../application/use-cases/queries/profile.queries';

@Controller()
export class JobSeekerProfileController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus
  ) {}

  private userId(req: any): string {
    return req.headers['x-user-id'] ?? '123e4567-e89b-12d3-a456-426614174000';
  }

  @Post('api/job-seekers/register')
  async register(@Body() body: any, @Res() res: Response) {
    const command = new RegisterJobSeekerCommand(
      body.firstName,
      body.lastName,
      body.email,
      body.mobile,
      body.gender,
      body.password
    );
    const result = await this.commandBus.execute(command);
    if (result.isSuccess) {
      return res.status(HttpStatus.CREATED).json({ jobSeekerProfileId: result.value });
    }
    const error = result.error!;
    const status = error.code.includes('DUPLICATE') ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST;
    return res.status(status).json({ error: error.message, code: error.code });
  }

  @Get('api/job-seekers/me')
  async getMe(@Req() req: any, @Res() res: Response) {
    const profile = await this.queryBus.execute(new GetMyProfileQuery(this.userId(req)));
    if (!profile) return res.status(HttpStatus.NOT_FOUND).send();
    return res.status(HttpStatus.OK).json(profile);
  }

  @Get('api/job-seekers/me/completeness')
  async getCompleteness(@Req() req: any, @Res() res: Response) {
    const dto = await this.queryBus.execute(new GetProfileCompletenessQuery(this.userId(req)));
    return res.status(HttpStatus.OK).json(dto ?? { percentage: 0, missingSections: [] });
  }

  @Post('api/job-seekers/me/education')
  async addEducation(@Body() body: any, @Req() req: any, @Res() res: Response) {
    const command = new AddEducationEntryCommand(
      this.userId(req),
      body.degree,
      body.institution,
      new Date(body.startDate),
      body.endDate ? new Date(body.endDate) : undefined,
      body.gpa
    );
    const result = await this.commandBus.execute(command);
    if (result.isSuccess) return res.status(HttpStatus.CREATED).send();
    return res.status(HttpStatus.BAD_REQUEST).json({ error: result.error!.message, code: result.error!.code });
  }

  @Get('api/job-seekers/me/resume/status')
  async resumeStatus(@Req() req: any, @Res() res: Response) {
    const dto = await this.queryBus.execute(new GetResumeParseStatusQuery(this.userId(req)));
    if (!dto) return res.status(HttpStatus.NOT_FOUND).send();
    return res.status(HttpStatus.OK).json(dto);
  }

  @Get('api/job-seekers/me/history')
  async history(@Req() req: any, @Res() res: Response) {
    const versions = await this.queryBus.execute(new GetEditHistoryQuery(this.userId(req)));
    return res.status(HttpStatus.OK).json(versions);
  }

  @Get('p/:slug')
  async publicProfile(@Param('slug') slug: string, @Res() res: Response) {
    const dto = await this.queryBus.execute(new GetPublicProfileQuery(slug));
    if (!dto) return res.status(HttpStatus.NOT_FOUND).send();
    return res.status(HttpStatus.OK).json(dto);
  }
}
