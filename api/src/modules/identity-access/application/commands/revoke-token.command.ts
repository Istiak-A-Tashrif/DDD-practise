import { ICommand } from '@nestjs/cqrs';

export class RevokeTokenCommand implements ICommand {
  constructor(
    public readonly userId: string,
    public readonly sessionId: string
  ) {}
}
