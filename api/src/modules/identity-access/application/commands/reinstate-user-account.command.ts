import { ICommand } from '@nestjs/cqrs';

export class ReinstateUserAccountCommand implements ICommand {
  constructor(
    public readonly userId: string,
    public readonly adminId: string
  ) {}
}
