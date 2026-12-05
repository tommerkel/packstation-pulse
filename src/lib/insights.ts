import type { Size } from "./dhl";

export interface Snapshot {
  taken_at: string;
  free_s: number;
  free_m: number;
  free_l: number;
  free_xl: number;
}

export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
export const SLOTS = ["Night", "Morning", "Midday", "Afternoon", "Evening"] as const;

/**
 * Slot of an hour in Berlin local time: 0-5 night, 6-10 morning, 11-13 midday, 14-17 afternoon, 18-23 evening.
 * @param hour Hour 0-23.
 * @returns Index into SLOTS.
 */
export function slotOf(hour: number): number {
  if (hour < 6) {
    return 0;
  }
  if (hour < 11) {
    return 1;
  }
  if (hour < 14) {
    return 2;
  }
  if (hour < 18) {
    return 3;
  }
  return 4;
}

interface DayHour {
  day: number;
  hour: number;
}

function berlinParts(iso: string): DayHour {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Berlin",
    weekday: "short",
    hour: "numeric",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const wd = parts.find((p) => p.type === "weekday")?.value ?? "Sun";
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? "0");
  return { day: Math.max(0, WEEKDAYS.map(String).indexOf(wd)), hour };
}

export function freeOf(s: Snapshot, size: Size): number {
  if (size === "s") {
    return s.free_s;
  }
  if (size === "m") {
    return s.free_m;
  }
  if (size === "l") {
    return s.free_l;
  }
  return s.free_xl;
}

/**
 * Share (0..1) of snapshots with at least one free locker of `size`, per weekday × slot. null = no data.
 * @param snaps Snapshots.
 * @param size Locker size.
 * @returns Grid [weekday][slot].
 */
export function availabilityGrid(snaps: Array<Snapshot>, size: Size): Array<Array<number | null>> {
  const hits = WEEKDAYS.map(() => SLOTS.map(() => 0));
  const totals = WEEKDAYS.map(() => SLOTS.map(() => 0));
  for (const s of snaps) {
    const { day, hour } = berlinParts(s.taken_at);
    const slot = slotOf(hour);
    const tRow = totals[day];
    const hRow = hits[day];
    if (tRow === undefined || hRow === undefined) {
      continue;
    }
    tRow[slot] = (tRow[slot] ?? 0) + 1;
    if (freeOf(s, size) > 0) {
      hRow[slot] = (hRow[slot] ?? 0) + 1;
    }
  }
  return totals.map((row, d) => row.map((t, sl) => (t === 0 ? null : (hits[d]?.[sl] ?? 0) / t)));
}

/**
 * Best weekday/slot, e.g. "Tue Morning", or null when nothing has been free yet.
 * @param grid Availability grid.
 * @returns Best cell or null.
 */
export function bestTime(grid: Array<Array<number | null>>): { day: string; slot: string; share: number } | null {
  let best: { day: string; slot: string; share: number } | null = null;
  grid.forEach((row, d) => {
    row.forEach((v, sl) => {
      if (v !== null && v > 0 && (best === null || v > best.share)) {
        best = { day: WEEKDAYS[d] ?? "", slot: SLOTS[sl] ?? "", share: v };
      }
    });
  });
  return best;
}
