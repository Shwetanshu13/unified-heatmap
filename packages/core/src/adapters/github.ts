import { PlatformAdapter, FetchOptions, DayActivity } from '../types.js';
import { bucketDate } from '../utils.js';

export interface GitHubCredentials {
  token: string;
  username: string;
}

export interface GitHubAdapterOptions extends FetchOptions {
  includeNonCommitContributions?: boolean;
}

const GITHUB_GRAPHQL_URL = 'https://api.github.com/graphql';

const QUERY = `
  query($username: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $username) {
      contributionsCollection(from: $from, to: $to) {
        commitContributionsByRepository {
          contributions(first: 100) {
            nodes {
              occurredAt
              commitCount
            }
            pageInfo {
              hasNextPage
              endCursor
            }
          }
        }
      }
    }
  }
`;

export const githubAdapter: PlatformAdapter<GitHubCredentials> = {
  name: 'github',
  stability: 'stable',
  async fetchRaw(credentials, opts: GitHubAdapterOptions) {
    if (!credentials.username) {
      throw new Error("GitHub adapter requires username in credentials");
    }

    if (!credentials.token) {
      // Fallback to HTML scraping
      const res = await fetch(`https://github.com/users/${credentials.username}/contributions`);
      if (!res.ok) {
        throw new Error(`GitHub HTML fetch error: ${res.status} ${res.statusText}`);
      }
      const html = await res.text();
      return { _htmlScraped: true, html };
    }

    const { from, to } = opts;
    let fromDate = from ? new Date(`${from}T00:00:00Z`) : new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);
    let toDate = to ? new Date(`${to}T23:59:59Z`) : new Date();

    const chunks = [];
    let currentFrom = new Date(fromDate);

    while (currentFrom < toDate) {
      let currentTo = new Date(currentFrom.getTime() + 364 * 24 * 60 * 60 * 1000); // 364 days max per chunk
      if (currentTo > toDate) {
        currentTo = toDate;
      }

      chunks.push({
        from: currentFrom.toISOString(),
        to: currentTo.toISOString()
      });

      currentFrom = new Date(currentTo.getTime() + 1000);
    }

    const results = await Promise.all(
      chunks.map(async (chunk) => {
        const res = await fetch(GITHUB_GRAPHQL_URL, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${credentials.token}`,
            'Content-Type': 'application/json',
            'User-Agent': 'unified-heatmap'
          },
          body: JSON.stringify({
            query: QUERY,
            variables: {
              username: credentials.username,
              from: chunk.from,
              to: chunk.to
            }
          })
        });

        if (!res.ok) {
          throw new Error(`GitHub API error: ${res.status} ${res.statusText}`);
        }

        const data = await res.json();
        if (data.errors) {
          throw new Error(`GitHub GraphQL error: ${data.errors.map((e: any) => e.message).join(', ')}`);
        }
        return data.data;
      })
    );

    return results; // Return the array of raw responses
  },

  normalize(raw: any, opts: GitHubAdapterOptions): DayActivity[] {
    if (raw && raw._htmlScraped) {
      const html = raw.html;
      const days: DayActivity[] = [];
      const tdRegex = /<td[^>]*data-date="([^"]+)"[^>]*id="([^"]+)"[^>]*>/g;
      let match;
      const idToDate = new Map<string, string>();
      while ((match = tdRegex.exec(html)) !== null) {
        idToDate.set(match[2], match[1]);
      }
      
      const ttRegex = /<tool-tip[^>]*for="([^"]+)"[^>]*>([^<]+)<\/tool-tip>/g;
      while ((match = ttRegex.exec(html)) !== null) {
        const id = match[1];
        const text = match[2];
        const date = idToDate.get(id);
        if (date) {
          let count = 0;
          if (!text.startsWith("No")) {
            const numMatch = text.match(/^([\d,]+)/);
            if (numMatch) {
              count = parseInt(numMatch[1].replace(/,/g, ''), 10);
            }
          }
          if (count > 0) {
            days.push({ date, count });
          }
        }
      }
      return days;
    }

    const timezone = opts.timezone || 'UTC';
    const dayMap = new Map<string, number>();

    const rawArray = Array.isArray(raw) ? raw : [raw];

    for (const data of rawArray) {
      if (!data?.user?.contributionsCollection?.commitContributionsByRepository) {
        continue;
      }
      const repos = data.user.contributionsCollection.commitContributionsByRepository;
      for (const repo of repos) {
        if (!repo.contributions?.nodes) continue;
        for (const node of repo.contributions.nodes) {
          const date = new Date(node.occurredAt);
          const bucket = bucketDate(date, timezone);
          dayMap.set(bucket, (dayMap.get(bucket) || 0) + node.commitCount);
        }
      }
    }

    return Array.from(dayMap.entries()).map(([date, count]) => ({ date, count }));
  }
};
