import { ICommand } from '@nestjs/cqrs';

export class DeactivateAccountCommand implements ICommand {
  constructor(public readonly userId: string) {}
}
