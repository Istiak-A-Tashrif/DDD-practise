import { VerificationStateMachine, EmployerProfileStatus } from '../services/verification-state-machine';
import { EmployerProfileCompletenessService } from '../services/employer-profile-completeness-service';
import { UploadPolicyService } from '../services/upload-policy-service';
import { FileReference, VirusScanResult, VirusScanStatus } from '../value-objects';

describe('Domain Services', () => {
  describe('VerificationStateMachine', () => {
    it('should allow legal transitions', () => {
      expect(VerificationStateMachine.ensureTransitionAllowed(
        EmployerProfileStatus.PendingActivation, 
        EmployerProfileStatus.PendingVerification
      ).isSuccess).toBe(true);

      expect(VerificationStateMachine.ensureTransitionAllowed(
        EmployerProfileStatus.Verified, 
        EmployerProfileStatus.Suspended
      ).isSuccess).toBe(true);
    });

    it('should block illegal transitions', () => {
      expect(VerificationStateMachine.ensureTransitionAllowed(
        EmployerProfileStatus.PendingActivation, 
        EmployerProfileStatus.Verified
      ).isFailure).toBe(true);

      expect(VerificationStateMachine.ensureTransitionAllowed(
        EmployerProfileStatus.Deactivated, 
        EmployerProfileStatus.Verified
      ).isFailure).toBe(true);
    });
  });

  describe('EmployerProfileCompletenessService', () => {
    it('should evaluate level 1 as complete when core fields present', () => {
      const completeness = EmployerProfileCompletenessService.evaluate({
        companyName: {}, email: {}, mobile: {}, companyIdentifier: {},
        website: null, industry: null, companySize: null, address: null, description: null
      });
      expect(completeness.level1Complete).toBe(true);
      expect(completeness.level2Complete).toBe(false);
    });

    it('should evaluate level 2 as complete when all fields present', () => {
      const completeness = EmployerProfileCompletenessService.evaluate({
        companyName: {}, email: {}, mobile: {}, companyIdentifier: {},
        website: {}, industry: {}, companySize: {}, address: {}, description: {}
      });
      expect(completeness.level1Complete).toBe(true);
      expect(completeness.level2Complete).toBe(true);
    });
  });

  describe('UploadPolicyService', () => {
    const cleanScan = VirusScanResult.clean(new Date());
    const infectedScan = VirusScanResult.infected(new Date());
    const validLogo = FileReference.create('key', 'logo.png', 'image/png', 1024).value;

    it('should validate a clean, small, correct-format logo', () => {
      expect(UploadPolicyService.validateLogo(validLogo, cleanScan).isSuccess).toBe(true);
    });

    it('should reject an infected logo', () => {
      const result = UploadPolicyService.validateLogo(validLogo, infectedScan);
      expect(result.isFailure).toBe(true);
      expect(result.error?.code).toBe('E-UPLOAD-VIRUS');
    });

    it('should reject invalid format', () => {
      const badFormat = FileReference.create('key', 'doc.pdf', 'application/pdf', 1024).value;
      expect(UploadPolicyService.validateLogo(badFormat, cleanScan).isFailure).toBe(true);
    });

    it('should reject oversized logo', () => {
      const hugeLogo = FileReference.create('key', 'logo.png', 'image/png', 10 * 1024 * 1024).value;
      expect(UploadPolicyService.validateLogo(hugeLogo, cleanScan).isFailure).toBe(true);
    });
  });
});
