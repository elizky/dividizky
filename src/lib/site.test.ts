import { describe, expect, it } from 'vitest';
import { CANONICAL_HOST, requestHost, shouldNoindex } from './site';

describe('host indexing', () => {
  it('indexes only dividizky.izky.dev', () => {
    expect(shouldNoindex(CANONICAL_HOST)).toBe(false);
    expect(shouldNoindex('dividizky.vercel.app')).toBe(true);
    expect(shouldNoindex('dividizky-git-feature-elizkys-projects.vercel.app')).toBe(true);
    expect(shouldNoindex('localhost')).toBe(true);
  });

  it('reads x-forwarded-host before host', () => {
    const headers = new Headers({
      host: 'localhost:3000',
      'x-forwarded-host': 'dividizky.vercel.app',
    });
    expect(requestHost(headers)).toBe('dividizky.vercel.app');
  });
});
