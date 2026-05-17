import { Injectable } from '@nestjs/common';
import { PasswordHasher } from '../../application/ports';
import { RawPassword, PasswordHash } from '../../domain';
import * as argon2 from 'argon2';

@Injectable()
export class Argon2PasswordHasher implements PasswordHasher {
  async hash(raw: RawPassword): Promise<PasswordHash> {
    const hashed = await argon2.hash(raw.value, {
      type: argon2.argon2id,
      memoryCost: 65536, // 64MB
      timeCost: 3,
      parallelism: 4
    });
    return PasswordHash.create('argon2id', hashed).value;
  }

  async verify(raw: RawPassword, stored: PasswordHash): Promise<boolean> {
    try {
      return await argon2.verify(stored.value, raw.value);
    } catch {
      return false;
    }
  }
}
