import type { ReactElement } from "react";
import { Button } from "@/components/ui/button";
import { SIZES } from "@/lib/dhl";
import type { Size } from "@/lib/dhl";
import { cn } from "@/lib/utils";

const ACTIVE = "border-brand bg-brand text-brand-foreground hover:bg-brand/90 hover:text-brand-foreground";

export function SizeFilter({
  value,
  shown,
  onChange,
}: {
  value: Size | undefined;
  shown: number;
  onChange: (size?: Size) => void;
}): ReactElement {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card p-3">
      <span className="font-display text-sm font-bold text-muted-foreground">Needs at least:</span>
      <div className="flex flex-wrap gap-1" role="group" aria-label="Filter by compartment size">
        <Button
          size="sm"
          variant="outline"
          className={cn(value === undefined && ACTIVE)}
          onClick={() => {
            onChange();
          }}
        >
          Any
        </Button>
        {SIZES.map((s) => (
          <Button
            key={s}
            size="sm"
            variant="outline"
            className={cn(value === s && ACTIVE)}
            aria-label={`Show only Packstations with a free ${s.toUpperCase()} compartment`}
            onClick={() => {
              onChange(s);
            }}
          >
            {s.toUpperCase()}
          </Button>
        ))}
      </div>
      <span className="ml-auto text-sm text-muted-foreground">
        {shown} {shown === 1 ? "station" : "stations"}
      </span>
    </div>
  );
}
