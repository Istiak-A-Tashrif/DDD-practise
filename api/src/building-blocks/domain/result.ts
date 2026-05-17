export class Error {
  constructor(public readonly code: string, public readonly message: string) {}

  static create(code: string, message: string): Error {
    return new Error(code, message);
  }
}

export class Result<T = void> {
  public readonly isSuccess: boolean;
  public readonly isFailure: boolean;
  public readonly error: Error | null;
  private readonly _value: T | null;

  private constructor(isSuccess: boolean, error: Error | null, value?: T) {
    if (isSuccess && error) {
      throw new Error('INVALID_OPERATION', 'A result cannot be successful and contain an error');
    }
    if (!isSuccess && !error) {
      throw new Error('INVALID_OPERATION', 'A failing result must contain an error');
    }

    this.isSuccess = isSuccess;
    this.isFailure = !isSuccess;
    this.error = error;
    this._value = value ?? null;
  }

  public get value(): T {
    if (!this.isSuccess) {
      throw new Error('INVALID_OPERATION', 'Cannot access the value of a failing result');
    }
    return this._value as T;
  }

  public static success<T>(value?: T): Result<T> {
    return new Result<T>(true, null, value);
  }

  public static failure<T>(error: Error): Result<T> {
    return new Result<T>(false, error);
  }

  public static combine(results: Result<any>[]): Result {
    for (const result of results) {
      if (result.isFailure) return result;
    }
    return Result.success();
  }
}
