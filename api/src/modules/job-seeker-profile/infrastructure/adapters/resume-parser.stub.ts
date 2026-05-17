import { Result } from '@building-blocks/domain';
import { Injectable } from '@nestjs/common';
import { IResumeParser } from '../../application/ports/external-services.port';
import { FileReference } from '../../domain/value-objects/file-reference.vo';
import { ParsedResumeData } from '../../domain/value-objects/parsed-resume-data.vo';
import { ConfidenceScore } from '../../domain/value-objects/confidence-score.vo';

@Injectable()
export class ResumeParserStub implements IResumeParser {
  async parse(file: FileReference): Promise<Result<ParsedResumeData>> {
    // Return dummy parsed data
    const confidence = ConfidenceScore.create(85).value!;
    const parsedData = new ParsedResumeData(
      { value: { name: 'John Doe' }, confidence },
      [], // education
      [], // experience
      []  // skills
    );
    return Result.success(parsedData);
  }
}
