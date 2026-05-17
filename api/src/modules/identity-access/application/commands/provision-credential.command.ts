import { ICommand } from '@nestjs/cqrs';

export class ProvisionCredentialCommand implements ICommand {
  constructor(
    public readonly email: string,
    public readonly mobile: string,
    public readonly password: string,
    public readonly role: string,
    public readonly ipAddress?: string
  ) {}
}
