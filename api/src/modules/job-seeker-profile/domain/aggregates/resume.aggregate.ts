import { AggregateRoot, Result, Error } from '@building-blocks/domain';
import { FileReference } from '../value-objects/file-reference.vo';
import { VirusScanResult, VirusScanStatus } from '../value-objects/virus-scan-result.vo';
import { ParsedResumeData } from '../value-objects/parsed-resume-data.vo';
import { ResumeUploadedIntegrationEvent, ResumeParsedIntegrationEvent } from '../events/integration-events';
import { ResumeScanFailed, ResumeParseFailed, ResumeFieldsConfirmed } from '../events/domain-events';

export enum ResumeParseStatus { Uploaded = 'Uploaded', Scanning = 'Scanning', Scanned = 'Scanned', Parsing = 'Parsing', Parsed = 'Parsed', Failed = 'Failed' }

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
    public readonly uploadedOnUtc: Date
  ) {
    super(id);
  }

  public static upload(id: string, jobSeekerProfileId: string, file: FileReference): Result<Resume> {
    const validMimes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'];
    if (!validMimes.includes(file.mimeType)) return Result.failure(new Error('E-UPLOAD-INVALID-FORMAT', 'Invalid file format.'));
    if (file.sizeBytes > 5 * 1024 * 1024) return Result.failure(new Error('E-UPLOAD-SIZE-EXCEEDED', 'File size exceeds 5MB.'));
    
    const resume = new Resume(id, jobSeekerProfileId, file, null, ResumeParseStatus.Uploaded, null, null, null, null, [], new Date());
    resume.raise(new ResumeUploadedIntegrationEvent(jobSeekerProfileId, id, file.mimeType, new Date()));
    return Result.success(resume);
  }

  // To be expanded with other behaviors...
}
