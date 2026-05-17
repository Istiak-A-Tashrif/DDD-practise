import { ValueObject, Result, Error } from '@building-blocks/domain';
import { SalaryExpectation } from './salary-expectation.vo';

export class JobPreferences extends ValueObject {
  private constructor(
    public readonly jobTypes: string[],
    public readonly industries: string[],
    public readonly locations: string[],
    public readonly workArrangements: string[],
    public readonly salaryExpectation?: SalaryExpectation
  ) {
    super();
  }

  public static create(
    jobTypes: string[],
    industries: string[],
    locations: string[],
    workArrangements: string[],
    salaryExpectation?: SalaryExpectation
  ): Result<JobPreferences> {
    if (!jobTypes || jobTypes.length === 0) {
      return Result.failure(new Error('E-INVALID-JOB-PREFERENCES', 'At least one job type is required.'));
    }
    // Simple subset check for workArrangements could be added here
    return Result.success(new JobPreferences(jobTypes, industries, locations, workArrangements, salaryExpectation));
  }
}
