import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { AppModule } from './../src/app.module';
import { 
  IdentityProvisioningApiToken, 
  TokenValidationApiToken, 
  IdentityProvisioningApi, 
  TokenValidationApi 
} from '../src/modules/identity-access/contracts';
import { PrismaService } from '../src/building-blocks/infrastructure/prisma/prisma.service';
import { UserAccountRepository, UnitOfWork } from '../src/modules/identity-access/application/repositories';
import { JwtSigner } from '../src/modules/identity-access/application/ports';
import { 
  UserAccount, 
  UserAccountId, 
  EmailAddress, 
  MobileNumber, 
  PasswordHash, 
  Credential, 
  AccessTokenSpec 
} from '../src/modules/identity-access/domain';
import { UserRole } from '../src/modules/identity-access/domain/enums';
import { Session } from '../src/modules/identity-access/domain/entities';
import { SessionId, DeviceFingerprint } from '../src/modules/identity-access/domain/value-objects';

describe('IdentityAccess Bounded Context (Integration & OHS)', () => {
  let app: INestApplication;
  let prismaService: PrismaService;
  let provisioningApi: IdentityProvisioningApi;
  let validationApi: TokenValidationApi;
  let accountRepo: UserAccountRepository;
  let unitOfWork: UnitOfWork;
  let jwtSigner: JwtSigner;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    prismaService = moduleFixture.get<PrismaService>(PrismaService);
    provisioningApi = moduleFixture.get<IdentityProvisioningApi>(IdentityProvisioningApiToken);
    validationApi = moduleFixture.get<TokenValidationApi>(TokenValidationApiToken);
    accountRepo = moduleFixture.get<UserAccountRepository>('UserAccountRepository');
    unitOfWork = moduleFixture.get<UnitOfWork>('UnitOfWork');
    jwtSigner = moduleFixture.get<JwtSigner>('JwtSigner');
  });

  beforeEach(async () => {
    // Empty modular tables to enforce clean database test isolation
    await prismaService.session.deleteMany();
    await prismaService.trustedDevice.deleteMany();
    await prismaService.backupCode.deleteMany();
    await prismaService.passwordResetToken.deleteMany();
    await prismaService.otpChallenge.deleteMany();
    await prismaService.userAccount.deleteMany();
    await prismaService.identityAccessOutboxMessage.deleteMany();
  });

  afterAll(async () => {
    // Database tear-down
    await prismaService.session.deleteMany();
    await prismaService.trustedDevice.deleteMany();
    await prismaService.backupCode.deleteMany();
    await prismaService.passwordResetToken.deleteMany();
    await prismaService.otpChallenge.deleteMany();
    await prismaService.userAccount.deleteMany();
    await prismaService.identityAccessOutboxMessage.deleteMany();
    await app.close();
  });

  it('should provision a new identity credential, save to database, and write outbox message', async () => {
    const email = 'new_candidate@test.com';
    const mobile = '+8801811111111';
    const password = 'SecurePassword123!';
    const role = 'JobSeeker';

    const result = await provisioningApi.ProvisionCredential(email, mobile, password, role);

    expect(result.isSuccess).toBe(true);
    expect(result.value?.UserId).toBeDefined();

    const dbAccount = await prismaService.userAccount.findUnique({
      where: { id: result.value!.UserId }
    });
    expect(dbAccount).not.toBeNull();
    expect(dbAccount!.email).toBe(email);
    expect(dbAccount!.mobile).toBe(mobile);
    expect(dbAccount!.role).toBe(role);
    expect(dbAccount!.status).toBe('PendingActivation');

    const outboxMsgs = await prismaService.identityAccessOutboxMessage.findMany();
    expect(outboxMsgs.length).toBeGreaterThan(0);
    expect(outboxMsgs[0].type).toBe('UserRegisteredDomainEvent');
  });

  it('should validate a valid cryptographically signed active token and active session', async () => {
    const accountId = UserAccountId.generate();
    const email = EmailAddress.create('active_user@test.com').value;
    const mobile = MobileNumber.create('+8801911111112').value;
    const passwordHash = PasswordHash.create('argon2id', 'some_fake_argon_hash').value;
    const credential = Credential.create(email, mobile, passwordHash).value;
    
    const account = UserAccount.provision(accountId, credential, UserRole.Employer);
    account.activate();

    const sessionId = SessionId.generate();
    const device = DeviceFingerprint.create('e2e-fingerprint').value;
    const { RefreshTokenHash } = await jwtSigner.issueRefreshToken();
    
    const session = Session.create(
      sessionId,
      'web',
      device,
      RefreshTokenHash,
      new Date(),
      new Date(Date.now() + 3600 * 1000)
    );
    account.sessions.push(session);

    await accountRepo.add(account);
    await unitOfWork.saveChanges();

    const spec = AccessTokenSpec.create(
      accountId.value,
      UserRole.Employer,
      account.permissions,
      [],
      sessionId.value,
      new Date(Date.now() + 1800 * 1000)
    ).value;

    const token = await jwtSigner.signAccessToken(spec);

    const validationResult = await validationApi.Validate(token);

    expect(validationResult.isSuccess).toBe(true);
    expect(validationResult.value!.UserId).toBe(accountId.value);
    expect(validationResult.value!.Role).toBe(UserRole.Employer);
    expect(validationResult.value!.SessionId).toBe(sessionId.value);
  });
});
