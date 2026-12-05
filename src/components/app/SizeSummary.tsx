import type { ReactElement } from "react";
import { SIZES } from "@/lib/dhl";
import type { Size } from "@/lib/dhl";

export function SizeSummary({ totals }: { totals: Record<Size, number> }): ReactElement {
  return (
    <div className="grid grid-cols-4 divide-x divide-border rounded-lg border border-border bg-card">
      {SIZES.map((s) => (
        <div key={s} className="px-2 py-3 text-center">
          <div className="font-display text-2xl font-bold text-brand sm:text-3xl">{totals[s]}</div>
          <div className="text-xs text-muted-foreground">Size {s.toUpperCase()} free</div>
        </div>
      ))}
    </div>
  );
}
