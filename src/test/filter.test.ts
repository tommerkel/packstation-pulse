import { describe, expect, it } from "vitest";
import { stationsWithFreeSize, totalFreeBySize } from "@/lib/filter";
import type { Free } from "@/lib/dhl";

const free = (s: number, m: number, l: number, xl: number): Free => ({ s, m, l, xl });
const at = (key: string, distance: number) => ({ key, distance });

describe("compartment size filter", () => {
  it("keeps only stations with a free M and puts the nearest first", () => {
    const stations = [at("1-20537175", 900), at("1-20537176", 300), at("1-20537177", 600)];
    const live = [
      { key: "1-20537175", free: free(2, 0, 1, 0) },
      { key: "1-20537176", free: free(0, 1, 0, 0) },
      { key: "1-20537177", free: free(0, 4, 0, 0) },
    ];
    expect(stationsWithFreeSize(stations, live, "m").map((s) => s.key)).toEqual(["1-20537176", "1-20537177"]);
  });

  it("drops stations with no live data and stations with none free", () => {
    const stations = [at("1-20537175", 100), at("1-20537176", 200)];
    const live = [
      { key: "1-20537175", free: null },
      { key: "1-20537176", free: free(0, 0, 0, 0) },
    ];
    expect(stationsWithFreeSize(stations, live, "xl")).toEqual([]);
  });

    it("sums free compartments per size over every station", () => {
      const live = [
        { key: "1-20537175", free: free(1, 2, 0, 0) },
        { key: "1-20537176", free: free(0, 1, 0, 3) },
        { key: "1-20537177", free: null },
      ];
      expect(totalFreeBySize(live)).toEqual({ s: 1, m: 3, l: 0, xl: 3 });
    });
});
