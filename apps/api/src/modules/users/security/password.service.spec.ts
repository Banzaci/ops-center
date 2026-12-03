import { describe, expect, it } from 'vitest';
import { PasswordService } from './password.service.js';

describe('PasswordService', () => {
  const service = new PasswordService();
  const password = 'ExampleTestPassword123!';

  // Ensure passwords are never stored in plaintext.
  it('should hash a password', async () => {
    const hash = await service.hash(password);

    expect(hash).not.toBe(password);
    expect(hash).toMatch(/^scrypt-v1:/);
  });

  // Ensure valid credentials can be verified.
  it('should verify a correct password', async () => {
    const hash = await service.hash(password);

    expect(await service.verify(password, hash)).toBe(true);
  });

  // Reject incorrect credentials.
  it('should reject an incorrect password', async () => {
    const hash = await service.hash(password);

    expect(await service.verify('incorrect', hash)).toBe(false);
  });

  // Ensure identical passwords produce different salted hashes.
  it('should generate unique hashes', async () => {
    const first = await service.hash(password);
    const second = await service.hash(password);

    expect(first).not.toBe(second);
  });

  // Reject malformed hashes without crashing.
  it('should reject an invalid hash', async () => {
    expect(await service.verify(password, 'invalid')).toBe(false);
  });
});