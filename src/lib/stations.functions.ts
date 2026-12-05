import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { toSummary } from "./dhl";
import type { StationDetail, StationSummary } from "./dhl";
import type { Snapshot } from "./insights";

const keySchema = z.object({ key: z.string().regex(/^1-\d{8}$/u) });

export const searchStations = createServerFn({ method: "GET" })
  .validator(z.object({ address: z.string().trim().min(2).max(120) }))
  .handler(async ({ data }): Promise<{ stations: Array<StationSummary>; error: string | null }> => {
    const { fetchNearby } = await import("./dhl.server");
    try {
      const list = await fetchNearby(data.address);
      return { stations: list.map((l) => toSummary(l)).slice(0, 30), error: null };
    } catch {
      return { stations: [], error: "DHL search is unavailable right now." };
    }
  });

export const getStationsLive = createServerFn({ method: "GET" })
  .validator(z.object({ keys: z.array(z.string().regex(/^1-\d{8}$/u)).max(30) }))
  .handler(async ({ data }): Promise<Array<StationDetail>> => {
    const { fetchStation } = await import("./dhl.server");
    const all = await Promise.all(data.keys.map((k) => fetchStation(k)));
    return all.flatMap((s) => (s === null ? [] : [s]));
  });

export const getStation = createServerFn({ method: "GET" })
  .validator(keySchema)
  .handler(async ({ data }): Promise<{ station: StationDetail | null; history: Array<Snapshot> }> => {
    const { fetchStation, recordSnapshot } = await import("./dhl.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const station = await fetchStation(data.key);
    if (station !== null) {
      await recordSnapshot(station);
    }
    const since = new Date(Date.now() - 28 * 864e5).toISOString();
    const { data: rows } = await supabaseAdmin
      .from("snapshots")
      .select("taken_at, free_s, free_m, free_l, free_xl")
      .eq("station_key", data.key)
      .gte("taken_at", since)
      .order("taken_at", { ascending: true })
      .limit(5000);
    return { station, history: rows ?? [] };
  });
