import { createAdminClient } from "@/lib/supabase-admin";
import { runSync } from "@/lib/hub/google-server";
export const maxDuration = 60;
export async function POST(request: Request) {
  const ticket = request.headers
    .get("authorization")
    ?.match(/^Bearer ([a-f0-9-]{36})$/)?.[1];
  if (!ticket) return new Response(null, { status: 401 });
  const db = createAdminClient();
  const now = new Date().toISOString();
  const { data: accepted } = await db
    .from("hub_sync_ticket")
    .delete()
    .eq("ticket", ticket)
    .gt("expires", now)
    .select("ticket")
    .maybeSingle();
  if (!accepted) return new Response(null, { status: 401 });
  const { data } = await db
    .from("hub_google")
    .select("actor,workspace")
    .not("credential", "is", null)
    .lte("next_run", now)
    .lt("until_at", now)
    .order("next_run")
    .limit(12)
    .throwOnError();
  const results = await Promise.allSettled(
    data.map((row) => runSync(row.actor, row.workspace)),
  );
  return Response.json({
    processed: results.length,
    ok: results.filter((r) => r.status === "fulfilled" && r.value === "ok")
      .length,
  });
}
