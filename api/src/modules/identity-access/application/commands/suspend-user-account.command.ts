import { ICommand } from '@nestjs/cqrs';

export class SuspendUserAccountCommand implements ICommand {
  constructor(
    public readonly userId: string,
    public readonly reason: string,
    public readonly adminId: string
  ) {}
}
