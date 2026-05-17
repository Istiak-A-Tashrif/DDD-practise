import { UserAccount } from '../user-account';
import { 
  UserAccountId, EmailAddress, MobileNumber, PasswordHash, Credential 
} from '../value-objects';
import { UserRole, AccountStatus } from '../enums';

describe('UserAccount Aggregate', () => {
  const setupAccount = () => {
    const id = UserAccountId.generate();
    const email = EmailAddress.create('test@example.com').value;
    const mobile = MobileNumber.create('+8801711223344').value;
    const passwordHash = PasswordHash.create('argon2id', 'hashedpassword123').value;
    const credential = Credential.create(email, mobile, passwordHash).value;
    const account = UserAccount.provision(id, credential, UserRole.JobSeeker);
    return { account, id, email, mobile, passwordHash, credential };
  };

  it('should provision an account in PendingActivation status', () => {
    const { account, email, mobile, passwordHash } = setupAccount();

    expect(account.status).toBe(AccountStatus.PendingActivation);
    expect(account.credential.email.value).toBe(email.value);
    expect(account.credential.mobile.value).toBe(mobile.value);
    expect(account.credential.passwordHash.value).toBe(passwordHash.value);
    expect(account.role).toBe(UserRole.JobSeeker);
    expect(account.permissions).toContain('profile:self');
    expect(account.identityVerified).toBe(false);
    expect(account.domainEvents.length).toBe(1); // UserRegisteredDomainEvent
  });

  it('should activate account successfully', () => {
    const { account } = setupAccount();
    const res = account.activate();
    expect(res.isSuccess).toBe(true);
    expect(account.status).toBe(AccountStatus.Active);
    expect(account.activatedOnUtc).toBeInstanceOf(Date);
  });

  it('should block logins on PendingActivation status', () => {
    const { account } = setupAccount();
    const res = account.recordSuccessfulLogin('Web', null as any, 'refresh-hash', new Date());
    expect(res.isFailure).toBe(true);
    expect(res.error!.code).toBe('INVALID_STATUS');
  });

  it('should allow logins on Active status and generate a Session', () => {
    const { account } = setupAccount();
    account.activate();
    const expiresAt = new Date(Date.now() + 3600 * 1000);
    const res = account.recordSuccessfulLogin('Web', null as any, 'refresh-hash', expiresAt);
    
    expect(res.isSuccess).toBe(true);
    expect(account.sessions.length).toBe(1);
    expect(account.sessions[0].refreshTokenHash).toBe('refresh-hash');
    expect(account.sessions[0].expiresOnUtc).toEqual(expiresAt);
  });

  it('should support MFA activation and backup code generation', () => {
    const { account } = setupAccount();
    account.activate();
    const hashes = ['code1', 'code2', 'code3'];
    const res = account.enableMfa('Totp', 'secret-key-ref', hashes);

    expect(res.isSuccess).toBe(true);
    expect(account.mfa.enabled).toBe(true);
    expect(account.mfa.method).toBe('Totp');
    expect(account.mfa.secretRef).toBe('secret-key-ref');
    expect(account.backupCodes.length).toBe(3);
    expect(account.backupCodes[0].codeHash).toBe('code1');
  });

  it('should enforce password history rules on changePassword', () => {
    const { account } = setupAccount();
    account.activate();

    const firstPass = 'newhashedpassword456';
    const firstChange = account.changePassword(firstPass);
    expect(firstChange.isSuccess).toBe(true);
    expect(account.credential.passwordHash.value).toBe(firstPass);

    // Try to reuse the old password (hashedpassword123 is in history now)
    const reuseChange = account.changePassword('hashedpassword123');
    expect(reuseChange.isFailure).toBe(true);
    expect(reuseChange.error!.code).toBe('E-RESET-INVALID-PASSWORD');
  });

  it('should support admin suspension and reinstatement', () => {
    const { account } = setupAccount();
    account.activate();

    const suspendRes = account.suspend('Violated TOS', 'admin-id');
    expect(suspendRes.isSuccess).toBe(true);
    expect(account.status).toBe(AccountStatus.Suspended);
    expect(account.suspendedReason).toBe('Violated TOS');

    const reinstateRes = account.reinstate('admin-id');
    expect(reinstateRes.isSuccess).toBe(true);
    expect(account.status).toBe(AccountStatus.Active);
    expect(account.suspendedReason).toBeNull();
  });
});
