import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { lazy, Suspense, useState } from "react";
import type { SyntheticEvent } from "react";
import { z } from "zod";
import { LocateFixed, Star } from "lucide-react";
import { Header } from "@/components/app/Header";
import { FreeBadges } from "@/components/app/FreeBadges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useFavorites } from "@/hooks/use-favorites";
import { parseStationQuery } from "@/lib/dhl";
import { getStationsLive, searchStations } from "@/lib/stations.functions";

const StationMap = lazy(() => import("@/components/app/StationMap").then((m) => ({ default: m.StationMap })));

export const Route = createFileRoute("/")({
  validateSearch: z.object({ q: z.coerce.string().optional() }),
  head: () => ({
    meta: [
      { title: "Fachfinder — live free DHL Packstation lockers" },
      { name: "description", content: "Search Packstations by postcode or station number and see free S/M/L/XL compartments right now." },
      { property: "og:title", content: "Fachfinder — live free DHL Packstation lockers" },
      { property: "og:description", content: "Free Packstation compartments around you, right now." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { q } = Route.useSearch();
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
            <Suspense fallback={<div className="h-80 rounded-lg bg-muted" />}>
              <StationMap stations={stations} />
            </Suspense>
            <h2 className="font-display text-2xl font-bold">{stations.length} Packstations near {placeLabel}</h2>
            <ul className="space-y-3">
              {stations.map((s) => {
                const d = liveQ.data?.find((x) => x.key === s.key);
                return (
                  <li key={s.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-lg border border-border bg-card p-4 sm:grid-cols-[minmax(0,1fr)_16rem_auto]">
                    <Link to="/station/$key" params={{ key: s.key }} className="min-w-0">
                      <div className="flex items-center gap-1 truncate font-bold">
                        Packstation {s.number}
                      </div>
                      <div className="truncate text-sm text-muted-foreground">
                        {s.street}, {s.zip} {s.city} · {Math.round(s.distance)} m
                      </div>
                    </Link>
                    <div className="col-span-2 row-start-2 sm:col-span-1 sm:row-start-auto">
                      {d === undefined ? <div className="h-10 animate-pulse rounded bg-muted" /> : <FreeBadges free={d.free} />}
                    </div>
                    <button
                      type="button"
                      aria-label={isFav(s.key) ? "Remove favorite" : "Add favorite"}
                      onClick={() => {
                        toggle(s.key);
                      }}
                      className="col-start-2 row-start-1 shrink-0 sm:col-start-auto sm:row-start-auto"
                    >
                      <Star className={isFav(s.key) ? "fill-primary text-brand" : "text-muted-foreground"} />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        <p className="pt-8 text-xs text-muted-foreground">Unofficial, open-source tool. Data from DHL's public location finder.</p>
      </main>
    </div>
  );
}
