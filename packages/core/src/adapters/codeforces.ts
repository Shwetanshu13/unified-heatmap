import { PlatformAdapter, FetchOptions, DayActivity } from '../types.js';
import { bucketDate } from '../utils.js';

export interface CodeforcesCredentials {
  handle: string;
}

export interface CodeforcesAdapterOptions extends FetchOptions {
  verdictFilter?: 'all' | 'OK';
}

const CF_API_URL = 'https://codeforces.com/api/user.status?handle=';

export const codeforcesAdapter: PlatformAdapter<CodeforcesCredentials> = {
  name: 'codeforces',
  stability: 'stable',
  async fetchRaw(credentials, opts) {
    if (!credentials.handle) {
      throw new Error("Codeforces adapter requires handle in credentials");
    }

    const res = await fetch(`${CF_API_URL}${credentials.handle}`);
    // Codeforces might return 400 with a JSON body {"status": "FAILED"} on bad handle
    const data = await res.json();

    if (data.status === 'FAILED') {
      throw new Error(`Codeforces API error: ${data.comment}`);
    }

    if (!res.ok) {
      throw new Error(`Codeforces HTTP error: ${res.status} ${res.statusText}`);
    }

    return data.result; // Array of submissions
  },

  normalize(raw: any, opts: CodeforcesAdapterOptions): DayActivity[] {
    const timezone = opts.timezone || 'UTC';
    const verdictFilter = opts.verdictFilter || 'all';
    
    if (!Array.isArray(raw)) {
      return [];
    }

    const dayMap = new Map<string, number>();

    for (const submission of raw) {
      if (verdictFilter === 'OK' && submission.verdict !== 'OK') {
        continue;
      }

      if (!submission.creationTimeSeconds) {
        continue;
      }

      const date = new Date(submission.creationTimeSeconds * 1000);
      const bucket = bucketDate(date, timezone);
      dayMap.set(bucket, (dayMap.get(bucket) || 0) + 1);
    }

    return Array.from(dayMap.entries()).map(([date, count]) => ({ date, count }));
  }
};
