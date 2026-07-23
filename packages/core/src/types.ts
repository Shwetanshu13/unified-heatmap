export interface DayActivity {
  /** "YYYY-MM-DD", bucketed in a single canonical timezone */
  date: string;
  /** raw activity count for that platform, that day */
  count: number;
}

export interface PlatformResult {
  /** "github" | "codeforces" | "leetcode" | ... */
  platform: string;
  status: "ok" | "error" | "partial";
  /** human-readable, only present if status !== "ok" */
  error?: string;
  /** empty array if status === "error" */
  data: DayActivity[];
}

export interface UnifiedDay {
  date: string;
  /** sum across all platforms */
  total: number;
  /** { github: 2, codeforces: 3, leetcode: 1 } */
  breakdown: Record<string, number>;
}

export interface UnifiedHeatmapResult {
  days: UnifiedDay[];
  /** per-platform status, so consumers can see which platforms succeeded/failed on this call */
  sources: PlatformResult[];
  /** ISO timestamp */
  generatedAt: string;
}

export interface FetchOptions {
  /** 
   * The canonical IANA timezone to bucket days by.
   * Defaults to "UTC".
   */
  timezone?: string;
  /** "YYYY-MM-DD" start date (inclusive) */
  from?: string;
  /** "YYYY-MM-DD" end date (inclusive) */
  to?: string;
  [key: string]: any;
}

export interface PlatformAdapter<TCredentials = unknown> {
  readonly name: string;
  readonly stability: "stable" | "best-effort";
  fetchRaw(credentials: TCredentials, opts: FetchOptions): Promise<unknown>;
  normalize(raw: unknown, opts: FetchOptions): DayActivity[];
}
