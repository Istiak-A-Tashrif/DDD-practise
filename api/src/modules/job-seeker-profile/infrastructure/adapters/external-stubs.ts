import { Injectable } from '@nestjs/common';
import { Result } from '@building-blocks/domain';
import { IVirusScanner, IObjectStorage, IQrCodeGenerator } from '../../application/ports/external-services.port';
import { ITaxonomyApi } from '../../application/ports/taxonomy.port';
import { FileReference } from '../../domain/value-objects/file-reference.vo';
import { VirusScanResult, VirusScanStatus } from '../../domain/value-objects/virus-scan-result.vo';
import { ParsedResumeData } from '../../domain/value-objects/parsed-resume-data.vo';
import { ConfidenceScore } from '../../domain/value-objects/confidence-score.vo';
import { CanonicalSkillRef } from '../../domain/value-objects/canonical-skill-ref.vo';
import { IResumeParser } from '../../application/ports/external-services.port';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class VirusScannerStub implements IVirusScanner {
  async scan(_file: FileReference): Promise<VirusScanResult> {
    return new VirusScanResult(VirusScanStatus.Clean, new Date());
  }
}

@Injectable()
export class ObjectStorageStub implements IObjectStorage {
  async store(content: Buffer, fileName: string, mimeType: string): Promise<Result<FileReference>> {
    return FileReference.create(`storage/${uuidv4()}`, fileName, mimeType, content.length);
  }
  async retrieve(_storageKey: string): Promise<Result<Buffer>> {
    return Result.success(Buffer.from(''));
  }
  async delete(_storageKey: string): Promise<void> {}
}

@Injectable()
export class QrCodeGeneratorStub implements IQrCodeGenerator {
  async generate(publicUrl: string): Promise<Result<FileReference>> {
    return FileReference.create(`qr/${uuidv4()}`, 'qrcode.png', 'image/png', 1024);
  }
}

@Injectable()
export class TaxonomyApiStub implements ITaxonomyApi {
  async mapSkill(rawSkillLabel: string): Promise<Result<CanonicalSkillRef>> {
    const code = rawSkillLabel.toLowerCase().replace(/\s+/g, '-').slice(0, 32);
    return CanonicalSkillRef.create(code, rawSkillLabel);
  }
  async isValidSkillCode(_taxonomyCode: string): Promise<boolean> {
    return true;
  }
}

@Injectable()
export class ResumeParserStubAdapter implements IResumeParser {
  async parse(file: FileReference): Promise<Result<ParsedResumeData>> {
    const conf = ConfidenceScore.create(85).value!;
    return Result.success(
      new ParsedResumeData(
        { value: {}, confidence: conf },
        [],
        [],
        []
      )
    );
  }
}
