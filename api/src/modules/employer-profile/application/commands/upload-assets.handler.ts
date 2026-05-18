import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject } from '@nestjs/common';
import { Result, Error } from '@building-blocks/domain';
import { EmployerProfileRepository, UnitOfWork } from '../repositories';
import { ObjectStorage, VirusScanner } from '../ports';
import { VirusScanResult, VirusScanStatus } from '../../domain/value-objects/virus-scan-result';
import { Shortlist } from '../../domain/shortlist';
import { EmployerProfileId } from '../../domain/value-objects';
import { ShortlistRepository } from '../repositories';

export class UploadEmployerLogoCommand {
  constructor(
    public readonly userId: string,
    public readonly fileName: string,
    public readonly mimeType: string,
    public readonly content: Buffer
  ) {}
}

@CommandHandler(UploadEmployerLogoCommand)
export class UploadEmployerLogoHandler implements ICommandHandler<UploadEmployerLogoCommand, Result<void>> {
  constructor(
    @Inject('EmployerProfileRepository') private readonly repo: EmployerProfileRepository,
    @Inject('UnitOfWork') private readonly uow: UnitOfWork,
    @Inject('ObjectStorage') private readonly storage: ObjectStorage,
    @Inject('VirusScanner') private readonly scanner: VirusScanner
  ) {}

  async execute(command: UploadEmployerLogoCommand): Promise<Result<void>> {
    const profile = await this.repo.getByUserId(command.userId);
    if (!profile) return Result.failure(Error.create('E-NOT-FOUND', 'Profile not found'));
    const stored = await this.storage.store(command.content, command.fileName, command.mimeType);
    if (stored.isFailure) return Result.failure(stored.error!);
    const scan = await this.scanner.scan(stored.value);
    if (scan.status === VirusScanStatus.Infected) {
      await this.storage.delete(stored.value.storageKey);
      return Result.failure(Error.create('E-UPLOAD-VIRUS', 'File infected'));
    }
    const r = profile.setLogo(stored.value, scan);
    if (r.isFailure) return r;
    await this.repo.update(profile);
    await this.uow.saveChanges();
    return Result.success();
  }
}

export class UploadCompanyImageCommand {
  constructor(
    public readonly userId: string,
    public readonly fileName: string,
    public readonly mimeType: string,
    public readonly content: Buffer
  ) {}
}

@CommandHandler(UploadCompanyImageCommand)
export class UploadCompanyImageHandler implements ICommandHandler<UploadCompanyImageCommand, Result<string>> {
  constructor(
    @Inject('EmployerProfileRepository') private readonly repo: EmployerProfileRepository,
    @Inject('UnitOfWork') private readonly uow: UnitOfWork,
    @Inject('ObjectStorage') private readonly storage: ObjectStorage,
    @Inject('VirusScanner') private readonly scanner: VirusScanner
  ) {}

  async execute(command: UploadCompanyImageCommand): Promise<Result<string>> {
    const profile = await this.repo.getByUserId(command.userId);
    if (!profile) return Result.failure(Error.create('E-NOT-FOUND', 'Profile not found'));
    const stored = await this.storage.store(command.content, command.fileName, command.mimeType);
    if (stored.isFailure) return Result.failure(stored.error!);
    const scan = await this.scanner.scan(stored.value);
    if (scan.status === VirusScanStatus.Infected) {
      await this.storage.delete(stored.value.storageKey);
      return Result.failure(Error.create('E-UPLOAD-VIRUS', 'File infected'));
    }
    const before = profile.images.length;
    const r = profile.addCompanyImage(stored.value, scan);
    if (r.isFailure) return Result.failure(r.error!);
    await this.repo.update(profile);
    await this.uow.saveChanges();
    const added = profile.images[profile.images.length - 1];
    return Result.success(added?.id.value ?? '');
  }
}

export class CreateShortlistCommand {
  constructor(public readonly userId: string, public readonly name: string) {}
}

@CommandHandler(CreateShortlistCommand)
export class CreateShortlistHandler implements ICommandHandler<CreateShortlistCommand, Result<string>> {
  constructor(
    @Inject('EmployerProfileRepository') private readonly profileRepo: EmployerProfileRepository,
    @Inject('ShortlistRepository') private readonly shortlistRepo: ShortlistRepository,
    @Inject('UnitOfWork') private readonly uow: UnitOfWork
  ) {}

  async execute(command: CreateShortlistCommand): Promise<Result<string>> {
    const profile = await this.profileRepo.getByUserId(command.userId);
    if (!profile) return Result.failure(Error.create('E-NOT-FOUND', 'Profile not found'));
    const profileIdRes = EmployerProfileId.create(profile.id.value);
    if (profileIdRes.isFailure) return Result.failure(profileIdRes.error!);
    const sl = Shortlist.create(profileIdRes.value, command.name);
    if (sl.isFailure) return Result.failure(sl.error!);
    await this.shortlistRepo.add(sl.value);
    await this.uow.saveChanges();
    return Result.success(sl.value.id.value);
  }
}
