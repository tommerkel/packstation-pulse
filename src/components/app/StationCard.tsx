import type { ReactElement } from "react";
import { Link } from "@tanstack/react-router";
import { Navigation, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { distanceLabel, SIZES } from "@/lib/dhl";
import type { StationDetail, StationSummary } from "@/lib/dhl";
import { cn } from "@/lib/utils";

export function StationCard({
  station,
  live,
  favorite,
  onToggle,
}: {
  station: StationSummary;
  live: StationDetail | null;
  favorite: boolean;
  onToggle: () => void;
}): ReactElement {
  const free = live === null ? null : live.free;
  const capacity = live === null ? null : live.capacity;
  const takenAt = live === null ? null : live.updatedAt;
  const total = free === null ? null : SIZES.reduce((sum, s) => sum + free[s], 0);
  const updated =
    takenAt === null
      ? null
      : new Date(takenAt).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });

  return (
    <article className="flex flex-col rounded-lg border border-border bg-card p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs text-muted-foreground">{distanceLabel(station.distance)}</div>
          <Link to="/station/$key" params={{ key: station.key }} className="group block">
            <span className="inline-block rounded bg-primary px-2 py-0.5 font-display text-sm font-bold text-primary-foreground">
              Packstation {station.number}
            </span>
            <h3 className="mt-1 truncate font-display text-lg font-bold group-hover:text-brand">
              {station.name === "" ? `Packstation ${station.number}` : station.name}
            </h3>
          </Link>
          <p className="truncate text-sm text-muted-foreground">
            {station.street}, {station.zip} {station.city}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <div className="font-display text-3xl font-bold text-brand">{total ?? "–"}</div>
          <div className="text-xs text-muted-foreground">free{capacity === null ? "" : ` / ${capacity}`}</div>
        </div>
      </div>

      {free === null ? (
        <p className="my-4 rounded bg-muted px-3 py-3 text-sm text-muted-foreground">No live data for this station.</p>
      ) : (
        <div className="my-4 grid grid-cols-4 gap-2">
          {SIZES.map((s) => {
            const n = free[s];
            return (
              <div
                key={s}
                className={cn(
                  "rounded-md px-2 py-2 text-center",
                  n === 0 && "bg-muted text-muted-foreground",
                  n > 0 && n < 5 && "bg-low text-card-foreground",
                  n >= 5 && "bg-ok text-brand-foreground",
                )}
              >
                <div className="text-xs font-bold uppercase">{s}</div>
                <div className="font-display text-xl font-bold">{n}</div>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-auto flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button type="button" aria-label={favorite ? "Remove favorite" : "Add favorite"} onClick={onToggle}>
            <Star className={cn("h-4 w-4", favorite && "fill-primary text-brand")} />
          </button>
          {updated !== null && <span className="text-xs text-muted-foreground">Updated {updated}</span>}
        </div>
        <Button size="sm" asChild className="bg-brand text-brand-foreground hover:bg-brand/90">
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${station.lat},${station.lng}`}
            target="_blank"
            rel="noreferrer"
          >
            <Navigation className="h-4 w-4" /> Navigate
          </a>
        </Button>
      </div>
    </article>
  );
}
