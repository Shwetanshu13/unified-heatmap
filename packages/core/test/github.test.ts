import { describe, it, expect } from 'vitest';
import { githubAdapter } from '../src/adapters/github.js';

const mockRaw = {
  user: {
    contributionsCollection: {
      commitContributionsByRepository: [
        {
          contributions: {
            nodes: [
              { occurredAt: '2023-10-01T10:00:00Z', commitCount: 3 },
              { occurredAt: '2023-10-01T15:00:00Z', commitCount: 2 },
              { occurredAt: '2023-10-02T08:00:00Z', commitCount: 1 }
            ]
          }
        },
        {
          contributions: {
            nodes: [
              { occurredAt: '2023-10-01T12:00:00Z', commitCount: 4 }
            ]
          }
        }
      ]
    }
  }
};

describe('githubAdapter', () => {
  it('normalizes raw github data correctly', () => {
    const result = githubAdapter.normalize(mockRaw, { timezone: 'UTC' });
    
    expect(result).toHaveLength(2);
    
    // Sums commits from the same day across nodes and repos
    const day1 = result.find(r => r.date === '2023-10-01');
    expect(day1?.count).toBe(9); // 3 + 2 + 4

    const day2 = result.find(r => r.date === '2023-10-02');
    expect(day2?.count).toBe(1);
  });

  it('respects timezone bucketing', () => {
    // 2023-10-01 23:00 UTC is 2023-10-02 04:30 in Asia/Kolkata
    const raw = {
      user: {
        contributionsCollection: {
          commitContributionsByRepository: [
            {
              contributions: {
                nodes: [
                  { occurredAt: '2023-10-01T23:00:00Z', commitCount: 5 }
                ]
              }
            }
          ]
        }
      }
    };

    const result = githubAdapter.normalize(raw, { timezone: 'Asia/Kolkata' });
    expect(result[0].date).toBe('2023-10-02');
    expect(result[0].count).toBe(5);
  });
});
