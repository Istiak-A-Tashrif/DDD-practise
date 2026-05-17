import { EmailAddress } from '../../domain/value-objects/email-address.vo';

describe('EmailAddress Value Object', () => {
  it('should create successfully with a valid email', () => {
    const result = EmailAddress.create('test@example.com');
    expect(result.isSuccess).toBe(true);
    expect(result.value.value).toBe('test@example.com');
  });

  it('should fail with an invalid email', () => {
    const result = EmailAddress.create('invalid-email');
    expect(result.isFailure).toBe(true);
    expect(result.error!.code).toBe('E-REG-INVALID-EMAIL');
  });
});
