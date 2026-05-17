import { Result } from '@building-blocks/domain';
import { RegisterJobSeekerCommandHandler, RegisterJobSeekerCommand } from '../../application/use-cases/commands/register-job-seeker.command';
import { IIdentityProvisioningApi } from '../../application/ports/identity-provisioning.port';
import { IJobSeekerProfileRepository, IProfileHistoryRepository, IUnitOfWork } from '../../application/ports/repositories.port';

describe('RegisterJobSeekerCommandHandler', () => {
  let handler: RegisterJobSeekerCommandHandler;
  let identityApiMock: jest.Mocked<IIdentityProvisioningApi>;
  let profileRepoMock: jest.Mocked<IJobSeekerProfileRepository>;
  let historyRepoMock: jest.Mocked<IProfileHistoryRepository>;
  let uowMock: jest.Mocked<IUnitOfWork>;

  beforeEach(() => {
    identityApiMock = {
      provisionCredential: jest.fn().mockResolvedValue(Result.success({ userId: '123' }))
    };
    profileRepoMock = {
      add: jest.fn(),
      getById: jest.fn(),
      getByUserId: jest.fn(),
      getBySlug: jest.fn(),
      update: jest.fn(),
      isSlugTaken: jest.fn(),
    };
    historyRepoMock = {
      add: jest.fn(),
      getByProfileId: jest.fn(),
      update: jest.fn(),
    };
    uowMock = {
      saveChanges: jest.fn()
    };

    handler = new RegisterJobSeekerCommandHandler(identityApiMock, profileRepoMock, historyRepoMock, uowMock);
  });

  it('should successfully register a job seeker', async () => {
    const command = new RegisterJobSeekerCommand('John', 'Doe', 'john@test.com', '+8801711111111', 'Male', 'Password123!');
    
    const result = await handler.execute(command);
    
    expect(result.isSuccess).toBe(true);
    expect(identityApiMock.provisionCredential).toHaveBeenCalled();
    expect(profileRepoMock.add).toHaveBeenCalled();
    expect(historyRepoMock.add).toHaveBeenCalled();
    expect(uowMock.saveChanges).toHaveBeenCalled();
  });
});
