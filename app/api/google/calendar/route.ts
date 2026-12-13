import { z } from "zod";
import { createAdminClient } from "@/lib/supabase-admin";
import { access, identity, origin, configured } from "@/lib/hub/google-server";
import { allPages, google } from "@/lib/hub/google";

const time = z.object({ dateTime: z.iso.datetime() });
const query = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("list"),
    from: z.iso.datetime(),
    to: z.iso.datetime(),
  }),
  z.object({
    action: z.literal("create"),
    summary: z.string().trim().min(1).max(1000),
    id: z.string().regex(/^[a-f0-9]{32}$/),
    start: time,
    end: time,
    meet: z.boolean(),
  }),
]);
const path = "calendar/v3/calendars/primary/events";
export async function POST(request: Request) {
  const actor = await identity();
  if (
    !actor ||
    !configured() ||
    request.headers.get("origin") !== origin() ||
    !request.headers.get("content-type")?.startsWith("application/json")
  )
    return Response.json({ error: "Sign in to continue." }, { status: 403 });
  try {
    const input = query.parse(await request.json());
    const { data } = await createAdminClient()
      .from("hub_google")
      .select("actor,credential,subject")
      .eq("actor", actor)
      .maybeSingle()
      .throwOnError();
    if (!data?.credential)
      return Response.json(
        { error: "Reconnect Google to open Calendar." },
        { status: 403 },
      );
    const session = await access(data);
    if (input.action === "list") {
      const range = Date.parse(input.to) - Date.parse(input.from);
      if (range <= 0 || range > 32 * 86400000) throw new Error();
      const params = new URLSearchParams({
        singleEvents: "true",
        orderBy: "startTime",
        timeMin: input.from,
        timeMax: input.to,
        fields:
          "nextPageToken,items(id,summary,htmlLink,hangoutLink,start,end)",
      });
      const events = await allPages(session, path + "?" + params);
      return Response.json(events, {
        headers: { "Cache-Control": "private, no-store" },
      });
    }
    if (Date.parse(input.end.dateTime) <= Date.parse(input.start.dateTime))
      throw new Error();
    const { id, summary, start, end, meet } = input;
    await google(session, path + "?conferenceDataVersion=1", "POST", {
      id,
      summary,
      start,
      end,
      conferenceData: meet
        ? {
            createRequest: {
              requestId: id,
              conferenceSolutionKey: { type: "hangoutsMeet" },
            },
          }
        : undefined,
    });
    return Response.json({ ok: true });
  } catch {
    return Response.json(
      { error: "Calendar request failed. Refresh or reconnect Google." },
      { status: 502 },
    );
  }
}
