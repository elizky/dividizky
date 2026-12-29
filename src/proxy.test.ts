import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { proxy } from './proxy';

const PRODUCTION_CSP =
  "default-src 'self'; script-src 'self' 'nonce-X' 'strict-dynamic' https://cloud.umami.is; connect-src 'self' https://cloud.umami.is https://gateway.umami.is; style-src 'self' 'nonce-X'; style-src-attr 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests;";

function cspOf(env: 'production' | 'development') {
  vi.stubEnv('NODE_ENV', env);
  return proxy(new NextRequest('http://localhost:3000/')).headers.get(
    'Content-Security-Policy'
  )!;
}

function directive(csp: string, name: string) {
  for (const part of csp.split(';')) {
    const t = part.trim();
    if (t === name || t.startsWith(`${name} `)) return t.slice(name.length).trim();
  }
  return '';
}

function normalizeNonce(csp: string) {
  return csp.replace(/'nonce-[^']+'/g, "'nonce-X'");
}

describe('CSP', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('production policy is unchanged', () => {
    const csp = cspOf('production');
    expect(normalizeNonce(csp)).toBe(PRODUCTION_CSP);
    expect(directive(csp, 'style-src')).toMatch(/^'self' 'nonce-[^']+'$/);
    expect(directive(csp, 'style-src')).not.toContain('unsafe-inline');
    expect(directive(csp, 'script-src')).not.toContain('unsafe-eval');
  });

  it('development allows inline styles without a style-src nonce', () => {
    const csp = cspOf('development');
    expect(directive(csp, 'style-src')).toBe("'self' 'unsafe-inline'");
    expect(directive(csp, 'style-src')).not.toContain('nonce-');
    expect(directive(csp, 'script-src')).toContain("'unsafe-eval'");
    expect(directive(csp, 'script-src')).toContain('nonce-');
  });
});
