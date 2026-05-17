import { Result, Error } from '@building-blocks/domain';
import { VerificationOutcome } from '../value-objects';

export enum EmployerProfileStatus {
  PendingActivation = 'PendingActivation',
  PendingVerification = 'PendingVerification',
  PendingManualVerification = 'PendingManualVerification',
  Verified = 'Verified',
  Rejected = 'Rejected',
  Suspended = 'Suspended',
  Deactivated = 'Deactivated'
}

export class VerificationStateMachine {
  private static readonly VALID_TRANSITIONS: Map<EmployerProfileStatus, EmployerProfileStatus[]> = new Map([
    [EmployerProfileStatus.PendingActivation, [EmployerProfileStatus.PendingVerification, EmployerProfileStatus.Suspended, EmployerProfileStatus.Deactivated]],
    [EmployerProfileStatus.PendingVerification, [EmployerProfileStatus.Verified, EmployerProfileStatus.PendingManualVerification, EmployerProfileStatus.Suspended, EmployerProfileStatus.Deactivated]],
    [EmployerProfileStatus.PendingManualVerification, [EmployerProfileStatus.Verified, EmployerProfileStatus.Rejected, EmployerProfileStatus.Suspended, EmployerProfileStatus.Deactivated]],
    [EmployerProfileStatus.Rejected, [EmployerProfileStatus.PendingManualVerification, EmployerProfileStatus.Suspended, EmployerProfileStatus.Deactivated]],
    [EmployerProfileStatus.Verified, [EmployerProfileStatus.Suspended, EmployerProfileStatus.Deactivated]],
    [EmployerProfileStatus.Suspended, [EmployerProfileStatus.PendingActivation, EmployerProfileStatus.PendingVerification, EmployerProfileStatus.PendingManualVerification, EmployerProfileStatus.Verified, EmployerProfileStatus.Rejected, EmployerProfileStatus.Deactivated]],
    [EmployerProfileStatus.Deactivated, []]
  ]);

  public static ensureTransitionAllowed(from: EmployerProfileStatus, to: EmployerProfileStatus): Result {
    if (from === to) return Result.success();

    const allowed = this.VALID_TRANSITIONS.get(from) || [];
    if (allowed.includes(to)) {
      return Result.success();
    }

    return Result.failure(Error.create('INVALID_STATUS_TRANSITION', `Transition from ${from} to ${to} is not allowed`));
  }
}
