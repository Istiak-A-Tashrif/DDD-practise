import { ICommand } from '@nestjs/cqrs';

export class ReactivateAccountCommand implements ICommand {
  constructor(
    public readonly userId: string,
    public readonly isAdminReactivation: boolean = false
  ) {}
}
