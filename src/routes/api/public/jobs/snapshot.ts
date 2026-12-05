import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

export const Route = createFileRoute("/api/public/jobs/snapshot")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure !== null) {
          return authFailure;
        }
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { fetchStation, recordSnapshot } = await import("@/lib/dhl.server");
        const { data } = await supabaseAdmin.from("tracked_stations").select("key").limit(200);
        const results = await Promise.all(
          (data ?? []).map(async (row) => {
            const s = await fetchStation(row.key);
            if (s === null) {
              return 0;
            }
            await recordSnapshot(s);
            return 1;
          }),
        );
        const saved = results.reduce<number>((a, b) => a + b, 0);
        return Response.json({ saved });
      },
    },
  },
});
