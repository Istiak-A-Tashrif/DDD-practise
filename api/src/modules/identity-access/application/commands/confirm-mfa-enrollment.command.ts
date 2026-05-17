import { ICommand } from '@nestjs/cqrs';

export class ConfirmMfaEnrollmentCommand implements ICommand {
  constructor(
    public readonly userId: string,
    public readonly code: string,
    public readonly secretRef: string
  ) {}
}
