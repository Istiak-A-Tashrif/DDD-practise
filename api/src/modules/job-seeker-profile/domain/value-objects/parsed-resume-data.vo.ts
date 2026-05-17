import { ValueObject } from '@building-blocks/domain';
import { ConfidenceScore } from './confidence-score.vo';

export interface ParsedField<T> {
  value: T;
  confidence: ConfidenceScore;
}

export class ParsedResumeData extends ValueObject {
  constructor(
    public readonly personal: ParsedField<any>,
    public readonly education: ParsedField<any>[],
    public readonly experience: ParsedField<any>[],
    public readonly skills: ParsedField<any>[]
  ) {
    super();
  }
}
