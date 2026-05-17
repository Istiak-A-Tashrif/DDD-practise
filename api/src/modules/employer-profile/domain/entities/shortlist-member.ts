import { Entity } from '@building-blocks/domain';
import { ShortlistMemberId } from '../value-objects';

export class ShortlistMember extends Entity<ShortlistMemberId> {
  private constructor(
    id: ShortlistMemberId,
    public readonly candidateUserId: string,
    public readonly matchScore: number | null,
    public readonly addedOnUtc: Date
  ) {
    super(id);
  }

  public static create(
    id: ShortlistMemberId,
    candidateUserId: string,
    matchScore: number | null,
    addedOnUtc: Date
  ): ShortlistMember {
    return new ShortlistMember(id, candidateUserId, matchScore, addedOnUtc);
  }
}
