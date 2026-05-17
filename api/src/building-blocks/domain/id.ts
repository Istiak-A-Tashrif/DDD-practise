import { ValueObject } from './value-object';

export abstract class Id extends ValueObject {
  protected constructor(public readonly value: string) {
    super();
  }

  public toString(): string {
    return this.value;
  }
}
