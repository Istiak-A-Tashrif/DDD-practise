import { Result } from '@building-blocks/domain';
import { FileReference } from '../../domain/value-objects/file-reference.vo';
import { VirusScanResult } from '../../domain/value-objects/virus-scan-result.vo';
import { ParsedResumeData } from '../../domain/value-objects/parsed-resume-data.vo';

export interface IResumeParser {
  parse(file: FileReference): Promise<Result<ParsedResumeData>>;
}

export interface IVirusScanner {
  scan(file: FileReference): Promise<VirusScanResult>;
}

export interface IObjectStorage {
  store(content: Buffer, fileName: string, mimeType: string): Promise<Result<FileReference>>;
  retrieve(storageKey: string): Promise<Result<Buffer>>;
  delete(storageKey: string): Promise<void>;
}

export interface IQrCodeGenerator {
  generate(publicUrl: string): Promise<Result<FileReference>>;
}
