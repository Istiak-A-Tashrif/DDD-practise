import { ICommand } from '@nestjs/cqrs';

export class ActivateAccountCommand implements ICommand {
  constructor(
    public readonly userId: string,
    public readonly otpCode: string,
    public readonly ipAddress?: string
  ) {}
}
