import { describe, it, expect } from 'vitest';
import { codeforcesAdapter } from '../src/adapters/codeforces.js';

const mockRaw = [
  { id: 1, creationTimeSeconds: 1696154400, verdict: 'OK' }, // 2023-10-01T10:00:00Z
  { id: 2, creationTimeSeconds: 1696172400, verdict: 'WRONG_ANSWER' }, // 2023-10-01T15:00:00Z
  { id: 3, creationTimeSeconds: 1696233600, verdict: 'OK' }, // 2023-10-02T08:00:00Z
];

describe('codeforcesAdapter', () => {
  it('normalizes raw codeforces data correctly, defaults to all verdicts', () => {
    const result = codeforcesAdapter.normalize(mockRaw, { timezone: 'UTC' });
    
    expect(result).toHaveLength(2);
    
    const day1 = result.find(r => r.date === '2023-10-01');
    expect(day1?.count).toBe(2);

    const day2 = result.find(r => r.date === '2023-10-02');
    expect(day2?.count).toBe(1);
  });

  it('filters by verdict OK if specified', () => {
    const result = codeforcesAdapter.normalize(mockRaw, { timezone: 'UTC', verdictFilter: 'OK' });
    
    expect(result).toHaveLength(2);
    
    const day1 = result.find(r => r.date === '2023-10-01');
    expect(day1?.count).toBe(1); // WRONG_ANSWER filtered out
  });

  it('respects timezone bucketing', () => {
    // 2023-10-01 23:00 UTC is 1696201200
    // In Asia/Kolkata, this is 2023-10-02 04:30
    const raw = [{ id: 4, creationTimeSeconds: 1696201200, verdict: 'OK' }];

    const result = codeforcesAdapter.normalize(raw, { timezone: 'Asia/Kolkata' });
    expect(result[0].date).toBe('2023-10-02');
    expect(result[0].count).toBe(1);
  });
});
