import { PlatformAdapter, UnifiedHeatmapResult, UnifiedDay, FetchOptions, PlatformResult } from './types.js';

function getDatesInRange(from: string, to: string): string[] {
  const dates: string[] = [];
  let current = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T00:00:00Z`);
  while (current <= end) {
    dates.push(current.toISOString().split('T')[0]);
    current.setUTCDate(current.getUTCDate() + 1);
  }
  return dates;
}

export async function aggregate(
  adapters: { adapter: PlatformAdapter<any>; credentials: any }[],
  opts: { timezone?: string; from?: string; to?: string }
): Promise<UnifiedHeatmapResult> {
  const fetchOpts: FetchOptions = {
    timezone: opts.timezone || 'UTC',
    from: opts.from,
    to: opts.to
  };

  const results = await Promise.allSettled(
    adapters.map(async ({ adapter, credentials }) => {
      try {
        const raw = await adapter.fetchRaw(credentials, fetchOpts);
        const data = adapter.normalize(raw, fetchOpts);
        return {
          platform: adapter.name,
          status: 'ok' as const,
          data
        };
      } catch (err: any) {
        return {
          platform: adapter.name,
          status: 'error' as const,
          error: err?.message || String(err),
          data: []
        };
      }
    })
  );

  const sources: PlatformResult[] = results.map((res, index) => {
    if (res.status === 'fulfilled') {
      return res.value;
    }
    return {
      platform: adapters[index].adapter.name,
      status: 'error' as const,
      error: res.reason?.message || String(res.reason),
      data: []
    };
  });

  const dayMap = new Map<string, UnifiedDay>();

  if (opts.from && opts.to) {
    const dates = getDatesInRange(opts.from, opts.to);
    for (const date of dates) {
      dayMap.set(date, { date, total: 0, breakdown: {} });
    }
  }

  for (const source of sources) {
    for (const activity of source.data) {
      if ((opts.from && activity.date < opts.from) || (opts.to && activity.date > opts.to)) {
        continue;
      }
      
      let day = dayMap.get(activity.date);
      if (!day) {
        if (opts.from && opts.to) {
          continue; // Out of range, skip
        }
        day = { date: activity.date, total: 0, breakdown: {} };
        dayMap.set(activity.date, day);
      }
      day.breakdown[source.platform] = (day.breakdown[source.platform] || 0) + activity.count;
      day.total += activity.count;
    }
  }

  const days = Array.from(dayMap.values()).sort((a, b) => a.date.localeCompare(b.date));

  return {
    days,
    sources,
    generatedAt: new Date().toISOString()
  };
}
