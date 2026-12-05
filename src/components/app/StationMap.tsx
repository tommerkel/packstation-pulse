import { useEffect, useRef } from "react";
import type { ReactElement } from "react";
import { useNavigate } from "@tanstack/react-router";
import leafletCss from "leaflet/dist/leaflet.css?url";
import type { StationSummary } from "@/lib/dhl";

export function StationMap({ stations }: { stations: Array<StationSummary> }): ReactElement {
  const ref = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  useEffect(() => {
    const el = ref.current;
    let cleanup = (): void => {};
    if (el === null || stations.length === 0) {
      return cleanup;
    }
    let cancelled = false;
    const setup = async (): Promise<void> => {
      const { default: L } = await import("leaflet");
      if (cancelled) {
        return;
      }
      const map = new L.Map(el, { scrollWheelZoom: false });
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap",
      }).addTo(map);
      const pts: Array<[number, number]> = [];
      for (const s of stations) {
        pts.push([s.lat, s.lng]);
        L.circleMarker([s.lat, s.lng], { radius: 8, color: "#c4001a", fillColor: "#ffcc00", fillOpacity: 1, weight: 3 })
          .addTo(map)
          .bindTooltip(`Packstation ${s.number} · ${s.street}`)
          .on("click", () => {
            void navigate({ to: "/station/$key", params: { key: s.key } });
          });
      }
      map.fitBounds(L.latLngBounds(pts), { padding: [24, 24] });
      cleanup = (): void => {
        map.remove();
      };
    };
    void setup();
    return () => {
      cancelled = true;
      cleanup();
    };
  }, [stations, navigate]);
  return (
    <>
      <link rel="stylesheet" href={leafletCss} />
      <div ref={ref} className="h-80 w-full overflow-hidden rounded-lg border border-border" aria-label="Map of stations" />
    </>
  );
}
