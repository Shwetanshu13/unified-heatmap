import { describe, it, expect } from 'vitest';
import { leetcodeAdapter } from '../src/adapters/leetcode.js';

describe('leetcodeAdapter', () => {
  it('normalizes raw leetcode data correctly', () => {
    // 1696118400 is 2023-10-01T00:00:00Z
    // 1696204800 is 2023-10-02T00:00:00Z
    const mockRaw = "{\"1696118400\": 2, \"1696204800\": 5}";

    const result = leetcodeAdapter.normalize(mockRaw, { timezone: 'UTC' });
    
    expect(result).toHaveLength(2);
    
    const day1 = result.find(r => r.date === '2023-10-01');
    expect(day1?.count).toBe(2);

    const day2 = result.find(r => r.date === '2023-10-02');
    expect(day2?.count).toBe(5);
  });

  it('handles invalid JSON safely', () => {
    const result = leetcodeAdapter.normalize("not a json string", { timezone: 'UTC' });
    expect(result).toHaveLength(0);
  });
});
