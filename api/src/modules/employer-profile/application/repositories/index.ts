import { EmployerProfile } from '../../domain/employer-profile';
import { Shortlist } from '../../domain/shortlist';
import { EmployerProfileId, ShortlistId } from '../../domain/value-objects';

export interface EmployerProfileRepository {
  getById(id: EmployerProfileId): Promise<EmployerProfile | null>;
  getByUserId(userId: string): Promise<EmployerProfile | null>;
  companyIdentifierExists(identifier: string): Promise<boolean>;
  add(profile: EmployerProfile): Promise<void>;
  update(profile: EmployerProfile): Promise<void>;
}

export interface ShortlistRepository {
  getById(id: ShortlistId): Promise<Shortlist | null>;
  getByEmployerProfileId(profileId: EmployerProfileId): Promise<Shortlist[]>;
  add(shortlist: Shortlist): Promise<void>;
  update(shortlist: Shortlist): Promise<void>;
}

export interface UnitOfWork {
  saveChanges(): Promise<void>;
}
