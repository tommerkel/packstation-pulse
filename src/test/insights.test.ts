import { describe, expect, it } from "vitest";
import { parseStationQuery } from "@/lib/dhl";
import { availabilityGrid, bestTime } from "@/lib/insights";

const snap = (iso: string, m: number) => ({ taken_at: iso, free_s: 0, free_m: m, free_l: 0, free_xl: 0 });

describe("station number search", () => {
  it("turns postcode + station number into a DHL key", () => {
    expect(parseStationQuery("20537 175")).toBe("1-20537175");
    expect(parseStationQuery("1-20537175")).toBe("1-20537175");
    expect(parseStationQuery("Hamburg")).toBeNull();
  });
});

describe("best time insights", () => {
  it("finds Tuesday morning when M lockers are usually free then", () => {
    // 2026-12-01 is a Tuesday; 08:00 UTC = 09:00 Berlin
    const grid = availabilityGrid(
      [snap("2026-12-01T08:00:00Z", 3), snap("2026-12-01T08:30:00Z", 2), snap("2026-12-02T17:00:00Z", 0)],
      "m",
    );
    expect(bestTime(grid)).toEqual({ day: "Tue", slot: "Morning", share: 1 });
    expect(grid[3]?.[4]).toBe(0);
  });
});
