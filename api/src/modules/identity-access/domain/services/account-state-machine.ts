import { AccountStatus } from '../enums';
import { Result, Error } from '@building-blocks/domain';

export class AccountStateMachine {
  private static readonly AllowedTransitions: Record<AccountStatus, AccountStatus[]> = {
    [AccountStatus.PendingActivation]: [
      AccountStatus.Active,
      AccountStatus.Suspended, // employer-reject path
    ],
    [AccountStatus.Active]: [
      AccountStatus.Suspended,
      AccountStatus.Deactivated,
    ],
    [AccountStatus.Suspended]: [
      AccountStatus.Active,
    ],
    [AccountStatus.Deactivated]: [
      AccountStatus.PendingActivation, // user self-reactivates via login + OTP
      AccountStatus.Active,            // admin reactivates directly
    ],
  };

  public static ensureTransitionAllowed(from: AccountStatus, to: AccountStatus): Result {
    if (from === to) {
      return Result.success();
    }

    const allowed = this.AllowedTransitions[from] ?? [];
    if (!allowed.includes(to)) {
      return Result.failure(
        Error.create(
          'INVALID_STATUS_TRANSITION',
          `Transition from status '${from}' to '${to}' is not allowed.`
        )
      );
    }

    return Result.success();
  }
}
