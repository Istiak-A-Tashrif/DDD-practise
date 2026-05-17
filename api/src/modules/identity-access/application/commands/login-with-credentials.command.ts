import { ICommand } from '@nestjs/cqrs';

export class LoginWithCredentialsCommand implements ICommand {
  constructor(
    public readonly identifier: string, // Email or mobile number
    public readonly password: string,
    public readonly channel: string, // 'web', 'mobile', etc.
    public readonly deviceFingerprint: string,
    public readonly rememberMe: boolean = false,
    public readonly ipAddress?: string
  ) {}
}
