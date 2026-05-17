import { AggregateRoot, Result, Error } from '@building-blocks/domain';
import { ShortlistId, EmployerProfileId, ShortlistMemberId } from './value-objects';
import { ShortlistMember } from './entities/shortlist-member';
import { CandidateRemovedFromTalentPoolDomainEvent, ShortlistDeletedDomainEvent, CandidateSavedToTalentPoolDomainEvent } from './events/shortlist-events';

export class Shortlist extends AggregateRoot<ShortlistId> {
  private _employerProfileId: EmployerProfileId;
  private _name: string;
  private _members: ShortlistMember[] = [];
  private _isDeleted: boolean = false;
  private _createdOnUtc: Date;
  private _updatedOnUtc: Date;

  private constructor(
    id: ShortlistId,
    employerProfileId: EmployerProfileId,
    name: string,
    createdOnUtc: Date = new Date()
  ) {
    super(id);
    this._employerProfileId = employerProfileId;
    this._name = name;
    this._createdOnUtc = createdOnUtc;
    this._updatedOnUtc = createdOnUtc;
  }

  // Getters
  get employerProfileId() { return this._employerProfileId; }
  get name() { return this._name; }
  get members(): ReadonlyArray<ShortlistMember> { return this._members; }
  get isDeleted() { return this._isDeleted; }
  get createdOnUtc() { return this._createdOnUtc; }
  get updatedOnUtc() { return this._updatedOnUtc; }

  public static create(employerProfileId: EmployerProfileId, name: string): Result<Shortlist> {
    if (!name || name.trim().length === 0) {
      return Result.failure(Error.create('INVALID_SHORTLIST_NAME', 'Shortlist name cannot be empty'));
    }

    if (name.length > 100) {
      return Result.failure(Error.create('INVALID_SHORTLIST_NAME', 'Shortlist name cannot exceed 100 characters'));
    }

    return Result.success(new Shortlist(ShortlistId.generate(), employerProfileId, name.trim()));
  }

  public rename(newName: string): Result {
    if (this._isDeleted) return Result.failure(Error.create('DELETED_SHORTLIST', 'Cannot mutate a deleted shortlist'));

    if (!newName || newName.trim().length === 0) {
      return Result.failure(Error.create('INVALID_SHORTLIST_NAME', 'Shortlist name cannot be empty'));
    }

    if (newName.length > 100) {
      return Result.failure(Error.create('INVALID_SHORTLIST_NAME', 'Shortlist name cannot exceed 100 characters'));
    }

    this._name = newName.trim();
    this._updatedOnUtc = new Date();
    return Result.success();
  }

  public addCandidate(candidateUserId: string, matchScore: number | null = null): Result {
    if (this._isDeleted) return Result.failure(Error.create('DELETED_SHORTLIST', 'Cannot mutate a deleted shortlist'));

    if (this._members.some(m => m.candidateUserId === candidateUserId)) {
      return Result.failure(Error.create('DUPLICATE_CANDIDATE', 'Candidate is already in this shortlist'));
    }

    const member = ShortlistMember.create(
      ShortlistMemberId.generate(),
      candidateUserId,
      matchScore,
      new Date()
    );

    this._members.push(member);
    this._updatedOnUtc = new Date();
    
    this.raise(new CandidateSavedToTalentPoolDomainEvent(
      this.id.value,
      candidateUserId
    ));
    return Result.success();
  }

  public removeCandidate(shortlistMemberId: ShortlistMemberId): Result {
    if (this._isDeleted) return Result.failure(Error.create('DELETED_SHORTLIST', 'Cannot mutate a deleted shortlist'));

    const initialLength = this._members.length;
    this._members = this._members.filter(m => !m.id.equals(shortlistMemberId));

    if (this._members.length === initialLength) {
      return Result.failure(Error.create('MEMBER_NOT_FOUND', 'Shortlist member not found'));
    }

    this._updatedOnUtc = new Date();
    this.raise(new CandidateRemovedFromTalentPoolDomainEvent(this._updatedOnUtc));
    return Result.success();
  }

  public delete(): void {
    if (this._isDeleted) return;

    this._isDeleted = true;
    this._updatedOnUtc = new Date();
    this.raise(new ShortlistDeletedDomainEvent(this._updatedOnUtc));
  }

  public static reconstitute(data: any): Shortlist {
    const shortlist = new Shortlist(
      data.id,
      data.employerProfileId,
      data.name,
      data.createdOnUtc
    );
    shortlist._isDeleted = data.isDeleted;
    shortlist._updatedOnUtc = data.updatedOnUtc;
    shortlist._members = data.members || [];
    return shortlist;
  }
}
