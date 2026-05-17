import { JobSeekerProfile, ProfileStatus } from '../../domain/aggregates/job-seeker-profile.aggregate';
import { PersonName } from '../../domain/value-objects/person-name.vo';
import { EmailAddress } from '../../domain/value-objects/email-address.vo';
import { MobileNumber } from '../../domain/value-objects/mobile-number.vo';
import { Gender } from '../../domain/value-objects/gender.vo';
import { v4 as uuidv4 } from 'uuid';

describe('JobSeekerProfile Aggregate', () => {
  let profile: JobSeekerProfile;

  beforeEach(() => {
    const name = PersonName.create('John', 'Doe').value;
    const email = EmailAddress.create('john@example.com').value;
    const mobile = MobileNumber.create('+8801711111111').value;
    const gender = Gender.create('Male').value;
    
    profile = JobSeekerProfile.register(uuidv4(), uuidv4(), name, email, mobile, gender).value;
  });

  it('should be created in PendingActivation status', () => {
    expect(profile.status).toBe(ProfileStatus.PendingActivation);
  });

  it('should activate successfully', () => {
    const result = profile.activate();
    expect(result.isSuccess).toBe(true);
    expect(profile.status).toBe(ProfileStatus.Active);
  });

  it('should not allow deactivation from PendingActivation', () => {
    const result = profile.deactivate();
    expect(result.isFailure).toBe(true);
    expect(result.error!.code).toBe('E-INVALID-STATE');
  });
});
