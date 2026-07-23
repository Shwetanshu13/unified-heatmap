import { PlatformAdapter, FetchOptions, DayActivity } from '../types.js';
import { bucketDate } from '../utils.js';

export interface LeetCodeCredentials {
  username: string;
}

const LEETCODE_GRAPHQL_URL = 'https://leetcode.com/graphql';

const QUERY = `
  query($username: String!) {
    matchedUser(username: $username) {
      userCalendar {
        submissionCalendar
      }
    }
  }
`;

export const leetcodeAdapter: PlatformAdapter<LeetCodeCredentials> = {
  name: 'leetcode',
  // Marked as best-effort because it relies on an undocumented, unofficial endpoint
  // that may change or block requests.
  stability: 'best-effort',
  
  async fetchRaw(credentials, opts) {
    if (!credentials.username) {
      throw new Error("LeetCode adapter requires username in credentials");
    }

    let res: Response;
    try {
      res = await fetch(LEETCODE_GRAPHQL_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        },
        body: JSON.stringify({
          query: QUERY,
          variables: { username: credentials.username }
        })
      });
    } catch (err: any) {
      throw new Error(`LeetCode network error: ${err.message || String(err)}`);
    }

    if (!res.ok) {
      throw new Error(`LeetCode HTTP error: ${res.status} ${res.statusText}`);
    }

    const data = await res.json();
    
    if (data.errors) {
      throw new Error(`LeetCode GraphQL error: ${data.errors.map((e: any) => e.message).join(', ')}`);
    }

    if (!data.data?.matchedUser) {
      throw new Error(`LeetCode user not found: ${credentials.username}`);
    }

    return data.data.matchedUser.userCalendar.submissionCalendar;
  },

  normalize(raw: any, opts: FetchOptions): DayActivity[] {
    const timezone = opts.timezone || 'UTC';
    
    if (typeof raw !== 'string') {
      return [];
    }

    let parsed: Record<string, number>;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      return [];
    }

    const dayMap = new Map<string, number>();

    for (const [timestampStr, count] of Object.entries(parsed)) {
      const timestamp = parseInt(timestampStr, 10);
      if (isNaN(timestamp)) continue;

      const date = new Date(timestamp * 1000);
      const bucket = bucketDate(date, timezone);
      
      dayMap.set(bucket, (dayMap.get(bucket) || 0) + count);
    }

    return Array.from(dayMap.entries()).map(([date, count]) => ({ date, count }));
  }
};
