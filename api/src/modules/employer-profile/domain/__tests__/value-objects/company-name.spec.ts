import { CompanyName } from '../../value-objects/company-name';

describe('CompanyName', () => {
  it('should create a valid company name', () => {
    const name = 'Acme Corp';
    const result = CompanyName.create(name);
    expect(result.isSuccess).toBe(true);
    expect(result.value.value).toBe(name);
  });

  it('should trim the company name', () => {
    const name = '  Acme Corp  ';
    const result = CompanyName.create(name);
    expect(result.isSuccess).toBe(true);
    expect(result.value.value).toBe('Acme Corp');
  });

  it('should fail if company name is empty', () => {
    const result = CompanyName.create('');
    expect(result.isFailure).toBe(true);
    expect(result.error?.code).toBe('INVALID_COMPANY_NAME');
  });

  it('should fail if company name is whitespace only', () => {
    const result = CompanyName.create('   ');
    expect(result.isFailure).toBe(true);
  });

  it('should fail if company name exceeds 200 characters', () => {
    const longName = 'a'.repeat(201);
    const result = CompanyName.create(longName);
    expect(result.isFailure).toBe(true);
    expect(result.error?.message).toContain('200 characters');
  });
});
