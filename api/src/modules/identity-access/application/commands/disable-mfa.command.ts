import { ICommand } from '@nestjs/cqrs';

export class DisableMfaCommand implements ICommand {
  constructor(
    public readonly userId: string,
    public readonly password: string
  ) {}
}
