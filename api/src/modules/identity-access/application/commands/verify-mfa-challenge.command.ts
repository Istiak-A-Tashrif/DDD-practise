import { ICommand } from '@nestjs/cqrs';

export class VerifyMfaChallengeCommand implements ICommand {
  constructor(
    public readonly userId: string,
    public readonly code: string, // TOTP code or backup code
    public readonly channel: string,
    public readonly deviceFingerprint: string,
    public readonly rememberMe: boolean = false,
    public readonly ipAddress?: string
  ) {}
}
