import { AggregateRoot, Result, Error } from '@building-blocks/domain';
import { FileReference } from '../value-objects/file-reference.vo';
import { VirusScanResult, VirusScanStatus } from '../value-objects/virus-scan-result.vo';
import { ParsedResumeData } from '../value-objects/parsed-resume-data.vo';
import { ResumeUploadedIntegrationEvent, ResumeParsedIntegrationEvent } from '../events/integration-events';
import { ResumeScanFailed, ResumeParseFailed, ResumeFieldsConfirmed } from '../events/domain-events';

export enum ResumeParseStatus {
  Uploaded = 'Uploaded',
  Scanning = 'Scanning',
  Scanned = 'Scanned',
  Parsing = 'Parsing',
  Parsed = 'Parsed',
  Failed = 'Failed',
}

export class Resume extends AggregateRoot<string> {
  private constructor(
    id: string,
    public readonly jobSeekerProfileId: string,
    public readonly file: FileReference,
    public scanResult: VirusScanResult | null,
    public parseStatus: ResumeParseStatus,
    public parsedData: ParsedResumeData | null,
    public parserName: string | null,
    public parsedOnUtc: Date | null,
    public failureReason: string | null,
    public mergedFieldKeys: string[],
    public readonly uploadedOnUtc: Date,
    public isSuperseded: boolean = false
  ) {
    super(id);
  }

  public static upload(id: string, jobSeekerProfileId: string, file: FileReference): Result<Resume> {
    const validMimes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain',
    ];
    if (!validMimes.includes(file.mimeType)) {
      return Result.failure(new Error('E-UPLOAD-INVALID-FORMAT', 'Invalid file format.'));
    }
    if (file.sizeBytes > 5 * 1024 * 1024) {
      return Result.failure(new Error('E-UPLOAD-SIZE-EXCEEDED', 'File size exceeds 5MB.'));
    }
    const resume = new Resume(
      id,
      jobSeekerProfileId,
      file,
      null,
      ResumeParseStatus.Uploaded,
      null,
      null,
      null,
      null,
      [],
      new Date()
    );
    resume.raise(new ResumeUploadedIntegrationEvent(jobSeekerProfileId, id, file.mimeType, new Date()));
    return Result.success(resume);
  }

  public recordScanResult(virusScanResult: VirusScanResult): Result<void> {
    if (this.parseStatus !== ResumeParseStatus.Uploaded) {
      return Result.failure(new Error('E-INVALID-STATE', 'Resume must be uploaded before scanning.'));
    }
    this.scanResult = virusScanResult;
    if (virusScanResult.status === VirusScanStatus.Infected) {
      this.parseStatus = ResumeParseStatus.Failed;
      this.failureReason = 'Virus detected';
      this.raise(new ResumeScanFailed(this.id, 'Virus detected'));
      return Result.failure(new Error('E-UPLOAD-VIRUS', 'File is infected.'));
    }
    this.parseStatus = ResumeParseStatus.Scanned;
    return Result.success();
  }

  public beginParsing(): Result<void> {
    if (this.parseStatus !== ResumeParseStatus.Scanned) {
      return Result.failure(new Error('E-INVALID-STATE', 'Resume must be scanned before parsing.'));
    }
    this.parseStatus = ResumeParseStatus.Parsing;
    return Result.success();
  }

  public recordParseSuccess(parsedData: ParsedResumeData, parserName: string): Result<void> {
    if (this.parseStatus !== ResumeParseStatus.Parsing) {
      return Result.failure(new Error('E-INVALID-STATE', 'Resume must be parsing.'));
    }
    this.parseStatus = ResumeParseStatus.Parsed;
    this.parsedData = parsedData;
    this.parserName = parserName;
    this.parsedOnUtc = new Date();
    this.raise(
      new ResumeParsedIntegrationEvent(
        this.jobSeekerProfileId,
        this.id,
        [],
        [],
        [],
        new Date()
      )
    );
    return Result.success();
  }

  public recordParseFailure(reason: string): Result<void> {
    if (this.parseStatus !== ResumeParseStatus.Parsing) {
      return Result.failure(new Error('E-INVALID-STATE', 'Resume must be parsing.'));
    }
    this.parseStatus = ResumeParseStatus.Failed;
    this.failureReason = reason;
    this.raise(new ResumeParseFailed(this.id, reason));
    return Result.success();
  }

  public confirmMergedFields(fieldKeys: string[]): Result<void> {
    if (this.parseStatus !== ResumeParseStatus.Parsed) {
      return Result.failure(new Error('E-INVALID-STATE', 'Resume must be parsed.'));
    }
    this.mergedFieldKeys = fieldKeys;
    this.raise(new ResumeFieldsConfirmed(this.id, fieldKeys));
    return Result.success();
  }

  public supersede(): void {
    this.isSuperseded = true;
  }
}
