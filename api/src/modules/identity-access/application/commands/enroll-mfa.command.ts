import { ICommand } from '@nestjs/cqrs';

export class EnrollMfaCommand implements ICommand {
  constructor(public readonly userId: string) {}
}
