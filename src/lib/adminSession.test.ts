import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createHmac } from 'node:crypto';
import { adminLoginConfigured, credentialsValid, issueToken, tokenValid } from './adminSession';

describe('administrative login configuration', () => {
  beforeEach(() => {
    vi.stubEnv('ADMIN_USER', 'test-administrator');
    vi.stubEnv('ADMIN_PASSWORD', 'local-test-password');
    vi.stubEnv('AUTH_SECRET', 'local-test-signing-secret');
  });
  afterEach(() => vi.unstubAllEnvs());

  it.each(['ADMIN_USER', 'ADMIN_PASSWORD', 'AUTH_SECRET'])('disables password login and tokens without %s', name => {
    const token = issueToken(1000).value;
    vi.stubEnv(name, '');
    expect(adminLoginConfigured()).toBe(false);
    expect(credentialsValid('admin', 'admin')).toBe(false);
    expect(credentialsValid('test-administrator', 'local-test-password')).toBe(false);
    expect(tokenValid(token, 1001)).toBe(false);
    expect(() => issueToken(1001)).toThrow();
  });

  it('preserves configured credentials and rejects the former defaults', () => {
    expect(credentialsValid('test-administrator', 'local-test-password')).toBe(true);
    expect(credentialsValid('admin', 'admin')).toBe(false);
    const token = issueToken(1000);
    expect(tokenValid(token.value, 1001)).toBe(true);
    expect(tokenValid(token.value, 1000 + token.maxAgeSec * 1000)).toBe(false);
    expect(tokenValid(token.value + '.extra', 1001)).toBe(false);
    expect(tokenValid('9999999999999.' + 'é'.repeat(43), 1001)).toBe(false);
  });

  it('rejects tokens signed with the former public fallback', () => {
    const expiresAt = 1000 + 12 * 3600_000;
    const signature = createHmac('sha256', 'yeahgrind-dev-secret').update(`admin:${expiresAt}`).digest('base64url');
    expect(tokenValid(`${expiresAt}.${signature}`, 1001)).toBe(false);
  });

  it('invalidates sessions after secret rotation or configuration removal', () => {
    const token = issueToken(1000).value;
    vi.stubEnv('AUTH_SECRET', 'rotated-test-secret');
    expect(tokenValid(token, 1001)).toBe(false);
    vi.stubEnv('AUTH_SECRET', '   ');
    expect(adminLoginConfigured()).toBe(false);
  });
});
