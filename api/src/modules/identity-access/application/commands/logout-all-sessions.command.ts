import { ICommand } from '@nestjs/cqrs';

export class LogoutAllSessionsCommand implements ICommand {
  constructor(public readonly userId: string) {}
}
