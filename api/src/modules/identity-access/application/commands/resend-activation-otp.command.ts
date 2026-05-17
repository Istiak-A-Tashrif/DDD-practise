import { ICommand } from '@nestjs/cqrs';

export class ResendActivationOtpCommand implements ICommand {
  constructor(
    public readonly userId: string,
    public readonly ipAddress?: string
  ) {}
}
