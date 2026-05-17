import { ValueObject } from '@building-blocks/domain';

export class VerificationFlags extends ValueObject {
  constructor(
    public readonly identityVerified: boolean,
    public readonly educationVerified: boolean,
    public readonly selfAttested: boolean
  ) {
    super();
  }
}
