import { SIZES } from "./dhl";
import type { Free, Size } from "./dhl";

/** A row from the live feed: station key plus its current free counts. */
export interface LiveEntry {
  key: string;
  free: Free | null;
}

/** A searchable station row: identity plus distance from the searched point. */
export interface Nearby {
  key: string;
  distance: number;
}

/**
 * Stations that have at least one free compartment of `size`, nearest first.
 * Stations without live data are left out: their availability cannot be confirmed.
 * @param stations Search results, in any order.
 * @param live Live free counts keyed by station.
 * @param size Compartment size to require.
 * @returns Matching stations sorted by distance ascending.
 */
export function stationsWithFreeSize<T extends Nearby>(
  stations: Array<T>,
  live: Array<LiveEntry>,
  size: Size,
): Array<T> {
  const freeByKey = new Map<string, Free | null>(live.map((e): [string, Free | null] => [e.key, e.free]));
  return stations
    .filter((s) => {
      const free = freeByKey.get(s.key) ?? null;
      return free !== null && free[size] > 0;
    })
    .toSorted((a, b) => a.distance - b.distance);
}

/**
 * Free compartments summed over every station, per size.
 * @param live Live free counts keyed by station.
 * @returns Total free compartments per size.
 */
export function totalFreeBySize(live: Array<LiveEntry>): Record<Size, number> {
  const totals: Record<Size, number> = { s: 0, m: 0, l: 0, xl: 0 };
  for (const entry of live) {
    const free = entry.free;
    if (free === null) {
      continue;
    }
    for (const size of SIZES) {
      totals[size] += free[size];
    }
  }
  return totals;
}
