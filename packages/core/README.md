# @unified-heatmap/core

Core library for fetching and aggregating coding activity across multiple platforms into a single, unified "heatmap" shape.

## Usage

```bash
npm install @unified-heatmap/core
# or
pnpm add @unified-heatmap/core
```

```typescript
import { aggregate, githubAdapter, codeforcesAdapter } from '@unified-heatmap/core';

async function fetchMyHeatmap() {
  const result = await aggregate([
    {
      adapter: githubAdapter,
      credentials: { username: 'your-github-username', token: process.env.GITHUB_TOKEN }
    },
    {
      adapter: codeforcesAdapter,
      credentials: { handle: 'your-cf-handle' }
    }
  ], {
    timezone: 'America/New_York', // Optional canonical timezone bucket (defaults to UTC)
    from: '2023-01-01',           // Optional start date (inclusive)
    to: '2023-12-31'              // Optional end date (inclusive)
  });

  console.log(result.days);
}
```

> **Note:** This package only handles data fetching. To actually render this data visually as a grid, pass the `result` to our sister package: [`@unified-heatmap/react`](../react).

## Stability & Supported Platforms

| Platform | Adapter | Stability | Credentials | Notes |
| --- | --- | --- | --- | --- |
| GitHub | `githubAdapter` | `stable` | `username`, `token` | Counts commit contributions to repositories |
| Codeforces | `codeforcesAdapter` | `stable` | `handle` | Counts submissions (optionally filter by `verdictFilter: 'OK'`) |

## Caching

`@unified-heatmap/core` does **not** cache data itself. It is a pure data-fetching and normalization library.
You should wrap this library in a caching layer (like Redis, a CDN edge cache, or Vercel Data Cache) because:
1. Re-fetching historical data that will never change is wasteful.
2. Some platforms have strict rate limits.

**Example usage in a serverless function (Next.js App Router):**
```ts
// app/api/heatmap/route.ts
import { aggregate, githubAdapter, codeforcesAdapter } from '@unified-heatmap/core';
import { NextResponse } from 'next/server';

export const revalidate = 86400; // Cache for 24 hours

export async function GET() {
  const result = await aggregate([...]);
  return NextResponse.json(result, {
    headers: {
      'Cache-Control': 's-maxage=3600, stale-while-revalidate=86400'
    }
  });
}
```

**⚠️ SECURITY WARNING:** Never call `aggregate()` directly from client-side browser code. Your credentials (like GitHub tokens) will leak, and unofficial endpoints may block your users.

## Known Limitations

- Codeforces adapter fetches all user submissions.
- GitHub adapter fetches commits.
