import { EmailAddress } from '../../value-objects/email-address';
import { MobileNumber } from '../../value-objects/mobile-number';
import { CompanyIdentifier } from '../../value-objects/company-identifier';
import { WebsiteUrl } from '../../value-objects/website-url';

describe('Common Value Objects', () => {
  describe('EmailAddress', () => {
    it('should create a valid email', () => {
      const result = EmailAddress.create('TEST@example.com');
      expect(result.isSuccess).toBe(true);
      expect(result.value.value).toBe('test@example.com'); // lower-cased
    });

    it('should fail on invalid email', () => {
      expect(EmailAddress.create('invalid-email').isFailure).toBe(true);
      expect(EmailAddress.create('test@').isFailure).toBe(true);
    });
  });

  describe('MobileNumber', () => {
    it('should create a valid mobile number with + prefix', () => {
      const result = MobileNumber.create('+8801711223344');
      expect(result.isSuccess).toBe(true);
      expect(result.value.value).toBe('+8801711223344');
    });

    it('should add +880 prefix if missing and starting with 0', () => {
      const result = MobileNumber.create('01711223344');
      expect(result.isSuccess).toBe(true);
      expect(result.value.value).toBe('+8801711223344');
    });

    it('should fail on invalid mobile format', () => {
      expect(MobileNumber.create('abc').isFailure).toBe(true);
      expect(MobileNumber.create('!@#').isFailure).toBe(true);
    });
  });

  describe('CompanyIdentifier', () => {
    it('should create a valid alphanumeric identifier', () => {
      const result = CompanyIdentifier.create('REG12345');
      expect(result.isSuccess).toBe(true);
    });

    it('should fail on non-alphanumeric', () => {
      expect(CompanyIdentifier.create('REG-123').isFailure).toBe(true);
    });
  });

  describe('WebsiteUrl', () => {
    it('should create a valid http/https URL', () => {
      expect(WebsiteUrl.create('https://example.com').isSuccess).toBe(true);
      expect(WebsiteUrl.create('http://example.com').isSuccess).toBe(true);
    });

    it('should fail on invalid protocol or format', () => {
      expect(WebsiteUrl.create('ftp://example.com').isFailure).toBe(true);
      expect(WebsiteUrl.create('not-a-url').isFailure).toBe(true);
    });
  });
});
