import { EmployerProfile } from '../employer-profile';
import { 
  CompanyName, EmailAddress, MobileNumber, CompanyIdentifier, 
  WebsiteUrl, CompanySize, Address, 
  CompanyDescription, VerificationOutcome, VirusScanResult,
  FileReference
} from '../value-objects';
import { EmployerProfileStatus } from '../services';

describe('EmployerProfile Aggregate', () => {
  const validL1 = {
    userId: 'user-123',
    companyName: CompanyName.create('Acme').value,
    email: EmailAddress.create('test@example.com').value,
    mobile: MobileNumber.create('+8801711223344').value,
    companyIdentifier: CompanyIdentifier.create('REG123').value
  };

  it('should register in PendingActivation status', () => {
    const profile = EmployerProfile.register(
      validL1.userId, validL1.companyName, validL1.email, 
      validL1.mobile, validL1.companyIdentifier
    );

    expect(profile.status).toBe(EmployerProfileStatus.PendingActivation);
    expect(profile.completeness.level1Complete).toBe(true);
    expect(profile.completeness.level2Complete).toBe(false);
  });

  it('should move to PendingVerification upon activation', () => {
    const profile = EmployerProfile.register(
      validL1.userId, validL1.companyName, validL1.email, 
      validL1.mobile, validL1.companyIdentifier
    );

    const result = profile.activate();
    expect(result.isSuccess).toBe(true);
    expect(profile.status).toBe(EmployerProfileStatus.PendingVerification);
  });

  it('should complete level 2 and update completeness', () => {
    const profile = EmployerProfile.register(
      validL1.userId, validL1.companyName, validL1.email, 
      validL1.mobile, validL1.companyIdentifier
    );
    profile.activate();

    const result = profile.completeLevel2(
      WebsiteUrl.create('https://acme.com').value,
      'Tech',
      CompanySize.create('Small').value,
      Address.create('L1', null, 'City', 'Dist', null, 'Country').value,
      CompanyDescription.create('Description').value
    );

    expect(result.isSuccess).toBe(true);
    expect(profile.completeness.level2Complete).toBe(true);
  });

  it('should handle verification flow', () => {
    const profile = EmployerProfile.register(
      validL1.userId, validL1.companyName, validL1.email, 
      validL1.mobile, validL1.companyIdentifier
    );
    profile.activate();
    // Complete L2
    profile.completeLevel2(
      WebsiteUrl.create('https://acme.com').value, 'Tech', 
      CompanySize.create('Small').value, 
      Address.create('L1', null, 'City', 'Dist', null, 'Country').value, 
      CompanyDescription.create('Desc').value
    );

    // Begin Auto
    profile.beginAutomaticVerification();
    expect(profile.verification.outcome).toBe(VerificationOutcome.AutoPending);

    // Pass Auto
    profile.recordAutomaticVerificationPassed('evidence-123');
    expect(profile.status).toBe(EmployerProfileStatus.Verified);
    expect(profile.verification.outcome).toBe(VerificationOutcome.AutoPassed);
  });

  it('should allow logo upload if clean', () => {
    const profile = EmployerProfile.register(
      validL1.userId, validL1.companyName, validL1.email, 
      validL1.mobile, validL1.companyIdentifier
    );
    const logo = FileReference.create('key', 'logo.png', 'image/png', 1024).value;
    const scan = VirusScanResult.clean(new Date());

    const result = profile.setLogo(logo, scan);
    expect(result.isSuccess).toBe(true);
    expect(profile.logo).toBe(logo);
  });
});
