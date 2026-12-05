import { z } from "zod";

export const SIZES = ["s", "m", "l", "xl"] as const;
export type Size = (typeof SIZES)[number];

export type Free = Record<Size, number>;

export const sizeSchema = z.enum(SIZES);

export interface StationSummary {
  key: string;
  number: string;
  name: string;
  street: string;
  zip: string;
  city: string;
  lat: number;
  lng: number;
  distance: number;
}

export interface StationDetail extends StationSummary {
  status: string;
  openAllDay: boolean;
  capacity: number | null;
  free: Free | null;
  updatedAt: string | null;
}

export const liveSchema = z.object({
  freeCompartmentsS: z.number().default(0),
  freeCompartmentsM: z.number().default(0),
  freeCompartmentsL: z.number().default(0),
  freeCompartmentsXl: z.number().default(0),
  operatingStatus: z.string().default(""),
  sourceTimestamp: z.string().default(""),
});

export const locationSchema = z.object({
  zipCode: z.string().default(""),
  city: z.string().default(""),
  street: z.string().default(""),
  houseNo: z.string().default(""),
  locationType: z.string().default(""),
  locationName: z.string().default(""),
  primaryKeyZipRegion: z.string().default(""),
  primaryKeyPF: z.string(),
  geoPosition: z.object({ distance: z.number().default(0), latitude: z.number(), longitude: z.number() }),
  pfOtherinfos: z.array(z.object({ type: z.string(), content: z.string() })).default([]),
  liveStatus: liveSchema.nullish(),
});

export type DhlLocation = z.infer<typeof locationSchema>;

export function toSummary(l: DhlLocation): StationSummary {
  return {
    key: l.primaryKeyPF,
    number: l.primaryKeyZipRegion,
    name: l.locationName,
    street: `${l.street} ${l.houseNo}`.trim(),
    zip: l.zipCode,
    city: l.city,
    lat: l.geoPosition.latitude,
    lng: l.geoPosition.longitude,
    distance: l.geoPosition.distance,
  };
}

export function toDetail(l: DhlLocation): StationDetail {
  const info = (t: string): string | undefined => l.pfOtherinfos.find((o) => o.type === t)?.content;
  const cap = info("capacity");
  const live = l.liveStatus;
  return {
    ...toSummary(l),
    status: info("packstation_betriebsstatus") ?? "",
    openAllDay: info("open_all_day") === "true",
    capacity: cap === undefined ? null : Number(cap),
    free:
      live === null || live === undefined
        ? null
        : { s: live.freeCompartmentsS, m: live.freeCompartmentsM, l: live.freeCompartmentsL, xl: live.freeCompartmentsXl },
    updatedAt: live === null || live === undefined || live.sourceTimestamp === "" ? null : live.sourceTimestamp,
  };
}

/**
 * Distance from the searched point as a short label, e.g. "154 m away".
 * @param metres Distance in metres.
 * @returns Label with the matching unit.
 */
export function distanceLabel(metres: number): string {
  return metres >= 1000 ? `${(metres / 1000).toFixed(1)} km away` : `${Math.round(metres)} m away`;
}

/**
 * "20537 175", "20537-175" or "1-20537175" → DHL primary key, else null.
 * @param q Search text.
 * @returns Station key or null.
 */
export function parseStationQuery(q: string): string | null {
  const t = q.trim();
  const direct = /^1-(\d{8})$/u.exec(t);
  if (direct !== null) {
    return t;
  }
  const m = /^(\d{5})[\s/-]+(\d{3})$/u.exec(t);
  if (m === null) {
    return null;
  }
  return `1-${m[1] ?? ""}${m[2] ?? ""}`;
}
