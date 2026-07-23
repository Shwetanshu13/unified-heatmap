import { describe, it, expect } from 'vitest';
import { aggregate } from '../src/aggregator.js';
import { PlatformAdapter } from '../src/types.js';

const mockAdapter1: PlatformAdapter<void> = {
  name: 'mock1',
  stability: 'stable',
  async fetchRaw() {
    return [{ date: '2023-10-02', count: 5 }];
  },
  normalize(raw: any) {
    return raw;
  }
};

const mockAdapterFail: PlatformAdapter<void> = {
  name: 'mockFail',
  stability: 'best-effort',
  async fetchRaw() {
    throw new Error('API down');
  },
  normalize() {
    return [];
  }
};

describe('aggregate', () => {
  it('tolerates one adapter throwing while others succeed', async () => {
    const result = await aggregate([
      { adapter: mockAdapter1, credentials: null },
      { adapter: mockAdapterFail, credentials: null }
    ], {});

    expect(result.sources).toHaveLength(2);
    
    const source1 = result.sources.find(s => s.platform === 'mock1');
    expect(source1?.status).toBe('ok');
    
    const sourceFail = result.sources.find(s => s.platform === 'mockFail');
    expect(sourceFail?.status).toBe('error');
    expect(sourceFail?.error).toBe('API down');

    expect(result.days).toHaveLength(1);
    expect(result.days[0].date).toBe('2023-10-02');
    expect(result.days[0].total).toBe(5);
    expect(result.days[0].breakdown).toEqual({ mock1: 5 });
  });

  it('fills gaps in date ranges (zero-count days present)', async () => {
    const result = await aggregate([
      { adapter: mockAdapter1, credentials: null }
    ], {
      from: '2023-10-01',
      to: '2023-10-04'
    });

    expect(result.days).toHaveLength(4);
    
    expect(result.days[0].date).toBe('2023-10-01');
    expect(result.days[0].total).toBe(0);

    expect(result.days[1].date).toBe('2023-10-02');
    expect(result.days[1].total).toBe(5);

    expect(result.days[3].date).toBe('2023-10-04');
    expect(result.days[3].total).toBe(0);
  });
});
