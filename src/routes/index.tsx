import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { lazy, Suspense, useState } from "react";
import type { SyntheticEvent } from "react";
import { z } from "zod";
import { LocateFixed } from "lucide-react";
import { Header } from "@/components/app/Header";
import { FreeBadges } from "@/components/app/FreeBadges";
import { SizeFilter } from "@/components/app/SizeFilter";
import { SizeSummary } from "@/components/app/SizeSummary";
import { StationCard } from "@/components/app/StationCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useFavorites } from "@/hooks/use-favorites";
import { distanceLabel, parseStationQuery, sizeSchema } from "@/lib/dhl";
import type { Size } from "@/lib/dhl";
import { stationsWithFreeSize, totalFreeBySize } from "@/lib/filter";
import { getStationsLive, searchStations } from "@/lib/stations.functions";

const StationMap = lazy(() => import("@/components/app/StationMap").then((m) => ({ default: m.StationMap })));

export const Route = createFileRoute("/")({
  validateSearch: z.object({ q: z.coerce.string().optional(), size: sizeSchema.optional() }),
  head: () => ({
    meta: [
      { title: "Fachfinder — live free DHL Packstation lockers" },
      { name: "description", content: "Search Packstations by postcode or station number, filter by compartment size and see free S/M/L/XL compartments right now." },
      { property: "og:title", content: "Fachfinder — live free DHL Packstation lockers" },
      { property: "og:description", content: "Free Packstation compartments around you, right now." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { q, size } = Route.useSearch();
  const navigate = useNavigate({ from: "/" });
  const [text, setText] = useState(q ?? "");
  const search = useServerFn(searchStations);
  const live = useServerFn(getStationsLive);
  const { favorites, toggle, isFav } = useFavorites();

  const results = useQuery({
    queryKey: ["search", q],
    queryFn: () => search({ data: { address: q ?? "" } }),
    enabled: q !== undefined && q.length > 1,
  });
  const stations = results.data?.stations ?? [];
  const keys = stations.map((s) => s.key);
  const liveQ = useQuery({
    queryKey: ["live", keys],
    queryFn: () => live({ data: { keys } }),
    enabled: keys.length > 0,
    refetchInterval: 120_000,
  });
  const favQ = useQuery({
    queryKey: ["live", "favs", favorites],
    queryFn: () => live({ data: { keys: favorites } }),
    enabled: favorites.length > 0,
  });

  const liveRows = liveQ.data ?? [];
  const liveReady = liveQ.data !== undefined || keys.length === 0;
  const totals = totalFreeBySize(liveRows);
  const shown = size === undefined || !liveReady ? stations : stationsWithFreeSize(stations, liveRows, size);
  const first = shown[0];
  const nearest = size !== undefined && liveReady && first !== undefined ? { size, station: first } : null;

  const setSize = (next?: Size): void => {
    void navigate({ search: { q, size: next } });
  };

  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState<string | null>(null);
  const isCoords = q !== undefined && /^-?\d+\.\d+,-?\d+\.\d+$/u.test(q);
  const placeLabel = isCoords ? "your location" : `“${q ?? ""}”`;

  const useLocation = (): void => {
    setLocError(null);
    if (!("geolocation" in navigator)) {
      setLocError("Your browser can't share a location. Type a postcode instead.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setText("");
        void navigate({ search: { q: `${pos.coords.latitude.toFixed(4)},${pos.coords.longitude.toFixed(4)}` } });
      },
      () => {
        setLocating(false);
        setLocError("Location not available. Allow location access or type a postcode.");
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
    );
  };

  const onSubmit = (e: SyntheticEvent<HTMLFormElement>): void => {
    e.preventDefault();
    const key = parseStationQuery(text);
    if (key !== null) {
      void navigate({ to: "/station/$key", params: { key } });
      return;
    }
    void navigate({ search: { q: text.trim() } });
  };

  return (
    <div className="min-h-screen bg-background">
      <Header title="Fachfinder" subtitle="Free compartments at Packstations around you, right now.">
        <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-2 rounded-lg bg-card p-4 shadow-sm sm:flex-row">
          <Button
            type="button"
            onClick={useLocation}
            disabled={locating}
            className="h-12 bg-brand px-6 font-bold text-brand-foreground hover:bg-brand/90"
          >
            <LocateFixed /> {locating ? "Locating…" : "Use my location"}
          </Button>
          <Input
            value={text}
            onChange={(e) => {
              setText(e.target.value);
            }}
            placeholder="or postcode, address, station e.g. 20537 175"
            aria-label="Search"
            className="h-12"
          />
          <Button type="submit" className="h-12 bg-brand px-8 font-bold text-brand-foreground hover:bg-brand/90">
            Search
          </Button>
        </form>
        {locError !== null && <p className="mt-2 text-sm font-medium text-brand">{locError}</p>}
      </Header>

      <main className="mx-auto max-w-5xl space-y-8 px-4 py-8">
        {favorites.length > 0 && (
          <section>
            <h2 className="mb-3 font-display text-2xl font-bold">Your favorites</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {(favQ.data ?? []).map((s) => (
                <Link key={s.key} to="/station/$key" params={{ key: s.key }} className="rounded-lg border border-border bg-card p-4 hover:border-brand">
                  <div className="mb-2 font-bold">Packstation {s.number} · {s.street}</div>
                  <FreeBadges free={s.free} />
                </Link>
              ))}
            </div>
          </section>
        )}

        {q === undefined && favorites.length === 0 && (
          <p className="py-16 text-center text-muted-foreground">Share your location or type a postcode, address or station number to start.</p>
        )}
        {results.isFetching && <p className="text-muted-foreground">Searching…</p>}
        {results.data?.error !== null && results.data?.error !== undefined && <p className="text-destructive">{results.data.error}</p>}
        {results.isSuccess && stations.length === 0 && <p className="text-muted-foreground">No Packstations found near {placeLabel}.</p>}

        {stations.length > 0 && (
          <section className="space-y-4">
            <SizeSummary totals={totals} />
            <SizeFilter value={size} shown={shown.length} onChange={setSize} />
            {size !== undefined && !liveReady && <p className="text-muted-foreground">Checking live availability…</p>}
            <h2 className="font-display text-2xl font-bold">
              {size === undefined
                ? `${stations.length} Packstations near ${placeLabel}`
                : `${shown.length} of ${stations.length} Packstations near ${placeLabel} have a free ${size.toUpperCase()}`}
            </h2>
            {nearest !== null && (
              <p className="font-medium text-ok">
                Nearest with a free {nearest.size.toUpperCase()}: Packstation {nearest.station.number} ·{" "}
                {distanceLabel(nearest.station.distance)}
              </p>
            )}
            {shown.length > 0 && (
              <Suspense fallback={<div className="h-80 rounded-lg bg-muted" />}>
                <StationMap stations={shown} />
              </Suspense>
            )}
            {size !== undefined && liveReady && shown.length === 0 && (
              <div className="rounded-lg border border-border bg-card p-6 text-center">
                <p className="font-medium">
                  None of the {stations.length} Packstations near {placeLabel} has a free {size.toUpperCase()} right now.
                </p>
                <Button
                  className="mt-3 bg-brand font-bold text-brand-foreground hover:bg-brand/90"
                  onClick={() => {
                    setSize();
                  }}
                >
                  Show all sizes
                </Button>
              </div>
            )}
            {liveReady ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {shown.map((s) => (
                  <StationCard
                    key={s.key}
                    station={s}
                    live={liveQ.data?.find((x) => x.key === s.key) ?? null}
                    favorite={isFav(s.key)}
                    onToggle={() => {
                      toggle(s.key);
                    }}
                  />
                ))}
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {shown.slice(0, 4).map((s) => (
                  <div key={s.key} className="h-48 animate-pulse rounded-lg bg-muted" />
                ))}
              </div>
            )}
          </section>
        )}
        <p className="pt-8 text-xs text-muted-foreground">Unofficial, open-source tool. Data from DHL's public location finder.</p>
      </main>
    </div>
  );
}
