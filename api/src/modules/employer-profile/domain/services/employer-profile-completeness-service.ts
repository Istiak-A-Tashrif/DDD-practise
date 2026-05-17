import { ProfileCompleteness } from '../value-objects';

export interface CompletenessInput {
  companyName: any;
  email: any;
  mobile: any;
  companyIdentifier: any;
  website: any;
  industry: any;
  companySize: any;
  address: any;
  description: any;
}

export class EmployerProfileCompletenessService {
  public static evaluate(input: CompletenessInput): ProfileCompleteness {
    const level1Complete = !!(
      input.companyName &&
      input.email &&
      input.mobile &&
      input.companyIdentifier
    );

    const level2Complete = !!(
      input.website &&
      input.industry &&
      input.companySize &&
      input.address &&
      input.description
    );

    // Using cast here because create returns Result, but this service is defined as pure and returning VO in the spec.
    // Actually, I'll use the .value directly since I know it's valid for boolean flags.
    return ProfileCompleteness.create(level1Complete, level2Complete).value;
  }
}
