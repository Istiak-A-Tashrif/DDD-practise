import { ICommand } from '@nestjs/cqrs';

export class RequestPasswordResetCommand implements ICommand {
  constructor(
    public readonly identifier: string, // Email or mobile
    public readonly ipAddress?: string
  ) {}
}
