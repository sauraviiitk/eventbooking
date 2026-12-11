import { describe, expect, it } from 'vitest';
import { BcryptPasswordHasher } from '@/infrastructure/security/BcryptPasswordHasher';

// Cost 4 is the bcrypt minimum: it keeps the test fast while exercising the real algorithm.
const hasher = new BcryptPasswordHasher(4);

describe('BcryptPasswordHasher', () => {
  it('never returns the plain password', async () => {
    const hash = await hasher.hash('secret123');

    expect(hash).not.toContain('secret123');
    expect(hash).toMatch(/^\$2[aby]\$04\$/);
  });

  it('salts each hash so equal passwords hash differently', async () => {
    expect(await hasher.hash('secret123')).not.toBe(await hasher.hash('secret123'));
  });

  it('verifies the right password and rejects a wrong one', async () => {
    const hash = await hasher.hash('secret123');

    expect(await hasher.verify('secret123', hash)).toBe(true);
    expect(await hasher.verify('secret124', hash)).toBe(false);
  });
});
