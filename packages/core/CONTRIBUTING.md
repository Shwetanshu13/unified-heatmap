# Contributing to @unified-heatmap/core

We welcome new adapters for platforms like HackerRank, GeeksForGeeks, AtCoder, etc.

## Adding a new Adapter

1. Implement the `PlatformAdapter` interface from `src/types.ts`.
2. Do not modify the core `aggregate()` function to accommodate your adapter.
3. If the platform has no official API, you may use scraping or unofficial endpoints, but you MUST mark the adapter `stability: "best-effort"` and include a try-catch block wrapping the network calls to return clear error strings if it fails.
4. Export your adapter in `src/index.ts`.
5. Add unit tests for your adapter's `normalize()` method in `test/your_adapter.test.ts` using fixture data (never hit live endpoints in tests).

### The `PlatformAdapter` Interface

```typescript
export interface PlatformAdapter<TCredentials = unknown> {
  readonly name: string;
  readonly stability: "stable" | "best-effort";
  
  // Fetch data from the platform. Throw an error if it fails.
  fetchRaw(credentials: TCredentials, opts: FetchOptions): Promise<unknown>;
  
  // Transform the raw data into an array of DayActivity { date: "YYYY-MM-DD", count: number }
  normalize(raw: unknown, opts: FetchOptions): DayActivity[];
}
```
