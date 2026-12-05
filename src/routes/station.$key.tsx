import { createFileRoute, notFound } from "@tanstack/react-router";
import type { ErrorComponentProps } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ExternalLink, Link2, Navigation, Star } from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { Header } from "@/components/app/Header";
import { FreeBadges } from "@/components/app/FreeBadges";
import { Button } from "@/components/ui/button";
import { useFavorites } from "@/hooks/use-favorites";
import { SIZES } from "@/lib/dhl";
import type { Size } from "@/lib/dhl";
import { availabilityGrid, bestTime, freeOf, SLOTS, WEEKDAYS } from "@/lib/insights";
import { getStation } from "@/lib/stations.functions";

const stationQuery = (key: string) =>
  queryOptions({
    queryKey: ["station", key],
    queryFn: async () => {
      const r = await getStation({ data: { key } });
      if (r.station === null) {
        throw notFound();
      }
      return { station: r.station, history: r.history };
    },
  });

export const Route = createFileRoute("/station/$key")({
  loader: ({ context, params }) => {
    if (!/^1-\d{8}$/u.test(params.key)) {
      throw notFound();
    }
    return context.queryClient.ensureQueryData(stationQuery(params.key));
  },
  head: ({ loaderData }) => {
    const t = loaderData === undefined ? "Packstation" : `Packstation ${loaderData.station.number}, ${loaderData.station.street} — free lockers`;
    const d = "Live free S/M/L/XL compartments and the best times to find one free.";
    return {
      meta: [
        { title: t },
        { name: "description", content: d },
        { property: "og:title", content: t },
        { property: "og:description", content: d },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
  component: StationPage,
  notFoundComponent: () => (
    <div className="p-10 text-center">
      <h1 className="text-2xl font-bold">Station not found</h1>
      <p className="text-muted-foreground">Check the postcode and station number.</p>
    </div>
  ),
  errorComponent: ({ error }: ErrorComponentProps) => (
    <div className="p-10 text-center text-destructive">{error instanceof Error ? error.message : "Could not load station"}</div>
  ),
});

function StationPage() {
  const { key } = Route.useParams();
  const { data } = useSuspenseQuery(stationQuery(key));
  const { station: s, history } = data;
  const { toggle, isFav } = useFavorites();
  const [size, setSize] = useState<Size>("m");
  const grid = availabilityGrid(history, size);
  const best = bestTime(grid);
  const chart = history.map((h) => ({
    t: new Date(h.taken_at).toLocaleString("de-DE", { weekday: "short", hour: "2-digit", minute: "2-digit" }),
    free: freeOf(h, size),
  }));

  return (
    <div className="min-h-screen bg-background">
      <Header title={`Packstation ${s.number}`} subtitle={`${s.name === "" ? "" : `${s.name} · `}${s.street}, ${s.zip} ${s.city}`}>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() => {
              toggle(s.key);
            }}
          >
            <Star className={isFav(s.key) ? "fill-primary text-brand" : ""} /> {isFav(s.key) ? "Favorite" : "Add to favorites"}
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              void navigator.clipboard.writeText(window.location.href).then(() => {
                toast.success("Link copied — bookmark or share it");
                return null;
              });
            }}
          >
            <Link2 /> Copy link
          </Button>
          <Button variant="outline" asChild>
            <a href={`https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`} target="_blank" rel="noreferrer">
              <Navigation /> Directions
            </a>
          </Button>
          <Button variant="outline" asChild>
            <a href={`https://www.dhl.de/de/privatkunden/dhl-standorte-finden.html?locationType=PACKSTATION&address=${encodeURIComponent(`${s.zip} ${s.street}`)}`} target="_blank" rel="noreferrer">
              <ExternalLink /> On dhl.de
            </a>
          </Button>
        </div>
        <p className="mt-3 text-sm text-foreground/80">
          {s.openAllDay ? "Open 24/7" : "Limited opening hours"}
          {s.capacity === null ? "" : ` · ${s.capacity} compartments`} · Station number {s.number}, postcode {s.zip}
        </p>
      </Header>
      <Toaster />
      <main className="mx-auto max-w-5xl space-y-8 px-4 py-8">
        <section className="rounded-lg border border-border bg-card p-6">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-2xl font-bold">Free right now</h2>
            <span className="text-sm text-muted-foreground">
              {s.status} {s.updatedAt !== null && `· updated ${new Date(s.updatedAt).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}`}
            </span>
          </div>
          <FreeBadges free={s.free} large />
        </section>

        <section className="rounded-lg border border-border bg-card p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-2xl font-bold">Best time to find a free locker</h2>
            <div className="flex gap-1" role="group" aria-label="Locker size">
              {SIZES.map((x) => (
                <Button key={x} size="sm" variant={x === size ? "default" : "outline"} onClick={() => { setSize(x); }}>
                  {x.toUpperCase()}
                </Button>
              ))}
            </div>
          </div>
          <p className="mb-4 text-lg">
            {history.length < 20
              ? `Collecting data — ${history.length} snapshot${history.length === 1 ? "" : "s"} so far. Insights appear after a few days.`
              : best === null
                ? `${size.toUpperCase()} lockers have not been seen free yet.`
                : `${size.toUpperCase()} lockers are usually free ${best.day} ${best.slot.toLowerCase()} (${Math.round(best.share * 100)}% of checks).`}
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-center text-sm">
              <thead>
                <tr>
                  <th />
                  {SLOTS.map((sl) => (
                    <th key={sl} className="p-1 font-medium text-muted-foreground">{sl}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {WEEKDAYS.map((d, i) => (
                  <tr key={d}>
                    <th className="p-1 text-left font-medium">{d}</th>
                    {(grid[i] ?? []).map((v, j) => (
                      <td key={j} className="p-1">
                        <div
                          className="rounded py-2 text-xs"
                          style={{ backgroundColor: v === null ? "var(--muted)" : `color-mix(in oklab, var(--ok) ${Math.round(v * 100)}%, var(--muted))` }}
                        >
                          {v === null ? "–" : `${Math.round(v * 100)}%`}
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {chart.length > 1 && (
            <div className="mt-6 h-56">
              <ResponsiveContainer>
                <AreaChart data={chart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="t" tick={{ fontSize: 11 }} minTickGap={40} />
                  <YAxis allowDecimals={false} width={30} />
                  <Tooltip />
                  <Area type="stepAfter" dataKey="free" stroke="var(--brand)" fill="var(--primary)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
          <p className="mt-3 text-xs text-muted-foreground">Checked every 15 minutes, Berlin time, last 4 weeks.</p>
        </section>
      </main>
    </div>
  );
}
