import { ICommand } from '@nestjs/cqrs';

export class CompletePasswordResetCommand implements ICommand {
  constructor(
    public readonly identifier: string,
    public readonly resetToken: string,
    public readonly newPassword: string,
    public readonly ipAddress?: string
  ) {}
}
