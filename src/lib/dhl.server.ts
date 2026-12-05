import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { locationSchema, toDetail } from "./dhl";
import type { StationDetail } from "./dhl";

const BASE = "https://www.dhl.de/int-postfinder/webservice/rest/v1";
const HEADERS = { "User-Agent": "Mozilla/5.0 (packstation-board; open source)", Accept: "application/json" };

export async function fetchNearby(address: string): Promise<Array<z.infer<typeof locationSchema>>> {
  const res = await fetch(`${BASE}/nearbySearch?address=${encodeURIComponent(address)}`, { headers: HEADERS });
  if (!res.ok) {
    throw new Error(`DHL search failed: ${res.status}`);
  }
  const body = z.object({ pfLocations: z.array(z.unknown()).default([]) }).parse(await res.json());
  return body.pfLocations
    .map((l) => locationSchema.safeParse(l))
    .flatMap((r) => (r.success ? [r.data] : []))
    .filter((l) => l.locationType === "PACKSTATION");
}

export async function fetchStation(key: string): Promise<StationDetail | null> {
  const res = await fetch(`${BASE}/locationByPrimaryKeyPF/${encodeURIComponent(key)}`, { headers: HEADERS });
  if (!res.ok) {
    return null;
  }
  const parsed = locationSchema.safeParse(await res.json());
  return parsed.success ? toDetail(parsed.data) : null;
}

export async function recordSnapshot(d: StationDetail): Promise<void> {
  if (d.free === null) {
    return;
  }
  await supabaseAdmin.from("tracked_stations").upsert({ key: d.key, label: `${d.name} ${d.street}`.trim() });
  await supabaseAdmin.from("snapshots").insert({
    station_key: d.key,
    free_s: d.free.s,
    free_m: d.free.m,
    free_l: d.free.l,
    free_xl: d.free.xl,
  });
}
