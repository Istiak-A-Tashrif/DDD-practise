import { ICommand } from '@nestjs/cqrs';

export class VerifyPasswordResetOtpCommand implements ICommand {
  constructor(
    public readonly identifier: string,
    public readonly code: string,
    public readonly ipAddress?: string
  ) {}
}
