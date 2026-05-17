import { ValueObject, Result, Error } from '@building-blocks/domain';

export enum VerificationOutcome {
  NotStarted = 'NotStarted',
  AutoPending = 'AutoPending',
  AutoPassed = 'AutoPassed',
  AutoFailed = 'AutoFailed',
  ManualPending = 'ManualPending',
  ManualPassed = 'ManualPassed',
  ManualRejected = 'ManualRejected'
}

export enum VerificationMethod {
  None = 'None',
  Automatic = 'Automatic',
  Manual = 'Manual'
}

export class VerificationState extends ValueObject {
  private constructor(
    public readonly outcome: VerificationOutcome,
    public readonly method: VerificationMethod,
    public readonly evidenceRef: string | null,
    public readonly rejectionReason: string | null,
    public readonly lastAttemptUtc: Date | null
  ) {
    super();
  }

  public static create(
    outcome: VerificationOutcome,
    method: VerificationMethod,
    evidenceRef: string | null = null,
    rejectionReason: string | null = null,
    lastAttemptUtc: Date | null = null
  ): Result<VerificationState> {
    if (outcome === VerificationOutcome.ManualRejected && (!rejectionReason || rejectionReason.trim().length === 0)) {
      return Result.failure(Error.create('INVALID_VERIFICATION_STATE', 'Rejection reason is required for ManualRejected outcome'));
    }

    return Result.success(new VerificationState(outcome, method, evidenceRef, rejectionReason, lastAttemptUtc));
  }

  public static notStarted(): VerificationState {
    return new VerificationState(VerificationOutcome.NotStarted, VerificationMethod.None, null, null, null);
  }
}
