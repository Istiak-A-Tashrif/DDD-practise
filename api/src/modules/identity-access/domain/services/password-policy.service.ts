import { Result } from '@building-blocks/domain';
import { RawPassword } from '../value-objects/raw-password';

export class PasswordPolicyService {
  public static validate(candidate: string, isResetPath: boolean = false): Result<RawPassword> {
    return RawPassword.create(candidate, isResetPath);
  }
}
