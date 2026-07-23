import { describe, it, expect } from 'vitest';
import { codechefAdapter } from '../src/adapters/codechef.js';

describe('codechefAdapter', () => {
  it('throws a not yet implemented error on fetchRaw', async () => {
    await expect(codechefAdapter.fetchRaw({ handle: 'test' }, {})).rejects.toThrow('Not yet implemented');
  });

  it('normalizes to empty array', () => {
    expect(codechefAdapter.normalize(null, {})).toEqual([]);
  });
});
