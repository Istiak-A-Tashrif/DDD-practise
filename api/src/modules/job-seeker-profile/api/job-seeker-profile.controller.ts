import { Controller, Post, Body, Res, HttpStatus } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { Response } from 'express';
import { RegisterJobSeekerCommand } from '../application/use-cases/commands/register-job-seeker.command';
import { AddEducationEntryCommand } from '../application/use-cases/commands/add-education-entry.command';

@Controller('api/job-seekers')
export class JobSeekerProfileController {
  constructor(private readonly commandBus: CommandBus, private readonly queryBus: QueryBus) {}

  @Post('register')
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
    } else {
      const error = result.error;
      // Map error codes to HTTP status (e.g., E-REG-DUPLICATE -> 409)
      const status = error.code.includes('DUPLICATE') ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST;
      return res.status(status).json({ error: error.message, code: error.code });
    }
  }

  @Post('me/education')
  async addEducation(@Body() body: any, @Res() res: Response) {
    // In a real app, user ID would come from the JWT token via a Guard/Decorator.
    const mockUserId = '123e4567-e89b-12d3-a456-426614174000'; 
    const command = new AddEducationEntryCommand(
      mockUserId,
      body.degree,
      body.institution,
      new Date(body.startDate),
      body.endDate ? new Date(body.endDate) : undefined,
      body.gpa
    );

    const result = await this.commandBus.execute(command);
    if (result.isSuccess) {
      return res.status(HttpStatus.CREATED).send();
    } else {
      return res.status(HttpStatus.BAD_REQUEST).json({ error: result.error!.message, code: result.error!.code });
    }
  }
}
