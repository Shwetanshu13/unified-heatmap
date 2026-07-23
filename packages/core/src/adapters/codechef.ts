import { PlatformAdapter, FetchOptions, DayActivity } from '../types.js';

export interface CodeChefCredentials {
  handle: string;
}

export const codechefAdapter: PlatformAdapter<CodeChefCredentials> = {
  name: 'codechef',
  stability: 'best-effort',
  
  async fetchRaw(credentials, opts): Promise<unknown> {
    if (!credentials.handle) {
      throw new Error("CodeChef adapter requires handle in credentials");
    }

    // CodeChef does not provide an official API and relies heavily on bot-protection,
    // making standard HTTP scraping unreliable.
    // See tracking issue: (URL to tracking issue)
    throw new Error(
      "Not yet implemented: CodeChef has no public API for submission heatmaps, " +
      "and reliable scraping without browser automation is currently unavailable."
    );
  },

  normalize(raw: any, opts: FetchOptions): DayActivity[] {
    return [];
  }
};
