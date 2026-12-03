import { Injectable } from '@nestjs/common';
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

const KEY_LENGTH = 64;

// Make password guessing computationally expensive.
const SCRYPT_OPTIONS = {
  N: 32768,
  r: 8,
  p: 3,
  maxmem: 64 * 1024 * 1024,
};

@Injectable()
export class PasswordService {
  // Generate a unique salt to prevent identical password hashes.
  async hash(password: string): Promise<string> {
    const salt = randomBytes(16).toString('hex');
    const key = await this.deriveKey(password, salt);

    return `scrypt-v1:${salt}:${key.toString('hex')}`;
  }

  // Compare derived keys without exposing password information.
  async verify(password: string, storedHash: string): Promise<boolean> {
    const [version, salt, hash, ...extra] = storedHash.split(':');

    if (
      version !== 'scrypt-v1' ||
      !salt ||
      !hash ||
      extra.length > 0 ||
      !/^[a-f0-9]{32}$/.test(salt) ||
      !/^[a-f0-9]{128}$/.test(hash)
    ) {
      return false;
    }

    const key = await this.deriveKey(password, salt);

    return timingSafeEqual(key, Buffer.from(hash, 'hex'));
  }

  // Offload expensive cryptographic work to the libuv thread pool.
  private deriveKey(password: string, salt: string): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      scrypt(password, salt, KEY_LENGTH, SCRYPT_OPTIONS, (error, key) => {
        if (error) {
          reject(error);
          return;
        }

        resolve(key);
      });
    });
  }
}