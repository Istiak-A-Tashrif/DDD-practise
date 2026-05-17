import { Injectable } from '@nestjs/common';
import { Result } from '@building-blocks/domain';
import { IdentityProvisioningApi, ProvisionedIdentity, VirusScanner, ObjectStorage } from '../../application/ports';
import { FileReference, VirusScanResult, VirusScanStatus } from '../../domain/value-objects';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class IdentityProvisioningStubAdapter implements IdentityProvisioningApi {
  async provisionCredential(email: string, mobile: string, password: string, role: string): Promise<Result<ProvisionedIdentity>> {
    console.log(`[STUB] Provisioning identity for ${email} with role ${role}`);
    return Result.success({ userId: uuidv4() });
  }
}

@Injectable()
export class VirusScannerStubAdapter implements VirusScanner {
  async scan(file: FileReference): Promise<VirusScanResult> {
    console.log(`[STUB] Scanning file ${file.originalFileName}`);
    return VirusScanResult.clean(new Date());
  }
}

@Injectable()
export class ObjectStorageStubAdapter implements ObjectStorage {
  async store(content: Buffer, fileName: string, mimeType: string): Promise<Result<FileReference>> {
    const key = `uploads/${uuidv4()}-${fileName}`;
    console.log(`[STUB] Storing file to ${key}`);
    return FileReference.create(key, fileName, mimeType, content.length);
  }

  async retrieve(storageKey: string): Promise<Result<Buffer>> {
    return Result.success(Buffer.from('stub-content'));
  }

  async delete(storageKey: string): Promise<void> {
    console.log(`[STUB] Deleting file ${storageKey}`);
  }
}
