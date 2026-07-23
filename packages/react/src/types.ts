export interface UnifiedDay {
  date: string;
  total: number;
  breakdown: Record<string, number>;
}

export interface PlatformResult {
  platform: string;
  status: "ok" | "error" | "partial";
  error?: string;
  data: any[];
}

export interface UnifiedHeatmapResult {
  days: UnifiedDay[];
  sources: PlatformResult[];
  generatedAt: string;
}

export interface UnifiedHeatmapProps {
  data: UnifiedHeatmapResult;
  /**
   * Custom mapping of platform IDs to human-readable names.
   * e.g., { github: "Commits", codeforces: "CF Submissions" }
   */
  labels?: Record<string, string>;
  /**
   * Defines colors based on the `total` count.
   * Format: array of strings from lowest intensity (e.g., 0) to highest.
   */
  colorScale?: string[];
}
