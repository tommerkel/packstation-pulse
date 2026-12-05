import type { ReactElement } from "react";
import { cn } from "@/lib/utils";
import { SIZES } from "@/lib/dhl";
import type { Free } from "@/lib/dhl";

export function FreeBadges({ free, large = false }: { free: Free | null; large?: boolean }): ReactElement {
  if (free === null) {
    return <p className="text-sm text-muted-foreground">No live data</p>;
  }
  return (
    <div className="grid grid-cols-4 gap-2">
      {SIZES.map((s) => {
        const n = free[s];
        return (
          <div
            key={s}
            className={cn(
              "rounded-md border text-center",
              large ? "p-4" : "px-2 py-1",
              n === 0 ? "border-border bg-muted text-muted-foreground" : n < 3 ? "border-low bg-low/40" : "border-ok/40 bg-ok/10",
            )}
          >
            <div className="text-xs font-bold uppercase">{s}</div>
            <div className={cn("font-display font-bold", large ? "text-4xl" : "text-lg", n >= 3 && "text-ok")}>{n}</div>
          </div>
        );
      })}
    </div>
  );
}
