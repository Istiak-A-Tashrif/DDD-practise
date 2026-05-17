import { Result } from '@building-blocks/domain';
import { FileReference, VirusScanResult } from '../../domain/value-objects';

export interface ProvisionedIdentity {
  userId: string;
}

export interface IdentityProvisioningApi {
  provisionCredential(email: string, mobile: string, password: string, role: string): Promise<Result<ProvisionedIdentity>>;
}

export interface VirusScanner {
  scan(file: FileReference): Promise<VirusScanResult>;
}

export interface ObjectStorage {
  store(content: Buffer, fileName: string, mimeType: string): Promise<Result<FileReference>>;
  retrieve(storageKey: string): Promise<Result<Buffer>>;
  delete(storageKey: string): Promise<void>;
}
