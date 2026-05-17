import { AdminActionType } from '../enums';
import { v4 as uuidv4 } from 'uuid';

export class AdminActionLog {
  private constructor(
    public readonly id: string,
    public readonly adminUserId: string,
    public readonly actionType: AdminActionType,
    public readonly targetUserId: string,
    public readonly reason: string | null,
    public readonly occurredOnUtc: Date
  ) {}

  public static record(
    adminUserId: string,
    actionType: AdminActionType,
    targetUserId: string,
    reason: string | null = null
  ): AdminActionLog {
    if (
      [AdminActionType.Suspended, AdminActionType.RejectedEmployer, AdminActionType.Deactivated].includes(actionType) &&
      (!reason || reason.trim().length === 0)
    ) {
      throw new Error(`Reason is required for admin action type: ${actionType}`);
    }

    return new AdminActionLog(
      uuidv4(),
      adminUserId,
      actionType,
      targetUserId,
      reason,
      new Date()
    );
  }

  public static hydrate(
    id: string,
    adminUserId: string,
    actionType: AdminActionType,
    targetUserId: string,
    reason: string | null,
    occurredOnUtc: Date
  ): AdminActionLog {
    return new AdminActionLog(
      id,
      adminUserId,
      actionType,
      targetUserId,
      reason,
      occurredOnUtc
    );
  }
}
