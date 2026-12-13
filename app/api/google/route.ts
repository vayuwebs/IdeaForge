import { randomBytes, createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  configured,
  identity,
  snapshot,
  destination,
  origin,
  callback,
  seal,
  runSync,
} from "@/lib/hub/google-server";
import { createAdminClient } from "@/lib/supabase-admin";
import { scopes } from "@/lib/hub/google";

export const maxDuration = 60;
const body = z.object({
  action: z.enum(["connect", "disconnect", "sync", "status"]),
  workspace: z.string().uuid(),
  project: z.string().uuid().optional(),
});
function reply(value: unknown, status = 200) {
  return NextResponse.json(value, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}
export async function POST(request: Request) {
  try {
    const actor = await identity();
    if (!actor) return reply({ error: "Sign in first." }, 401);
    if (!configured()) return reply({ configured: false });
    if (
      request.headers.get("origin") !== origin() ||
      !request.headers.get("content-type")?.startsWith("application/json")
    )
      return reply({ error: "Open IdeaForge at its production address." }, 403);
    const input = body.safeParse(await request.json());
    if (!input.success) return reply({ error: "Invalid request." }, 400);
    const { workspace, action, project } = input.data;
    const db = createAdminClient();
    if (action === "disconnect") {
      const { data } = await db
        .from("hub_google")
        .update({ credential: null, problem: null })
        .eq("actor", actor)
        .lt("until_at", new Date().toISOString())
        .select("actor")
        .throwOnError();
      if (!data?.length)
        return reply(
          { error: "Sync in progress. Try again in a minute." },
          409,
        );
      return reply({ configured: true });
    }
    if (action === "connect") {
      if (
        !project ||
        !destination(await snapshot(actor, workspace), actor, project)
      )
        return reply({ error: "Choose an active project." }, 403);
      const state = randomBytes(32).toString("base64url");
      const verifier = randomBytes(48).toString("base64url");
      const params = new URLSearchParams({
        client_id: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID!,
        redirect_uri: callback(),
        response_type: "code",
        scope:
          "openid email https://www.googleapis.com/auth/" +
          scopes["Google Tasks"] +
          " https://www.googleapis.com/auth/" +
          scopes.Calendar,
        access_type: "offline",
        prompt: "select_account consent",
        include_granted_scopes: "false",
        state,
        code_challenge: createHash("sha256")
          .update(verifier)
          .digest("base64url"),
        code_challenge_method: "S256",
      });
      const response = reply({
        url: "https://accounts.google.com/o/oauth2/v2/auth?" + params,
      });
      response.cookies.set(
        "if-google",
        seal(
          JSON.stringify({
            state,
            workspace,
            project,
            verifier,
            expires: Date.now() + 600000,
          }),
          "state:" + actor,
        ),
        {
          httpOnly: true,
          secure: true,
          sameSite: "lax",
          path: "/api/google/callback",
          maxAge: 600,
        },
      );
      return response;
    }
    if (action === "sync") await runSync(actor, workspace);
    const { data } = await db
      .from("hub_google")
      .select(
        "workspace,project,email,synced,problem,lease,until_at,credential",
      )
      .eq("actor", actor)
      .maybeSingle()
      .throwOnError();
    return reply({
      configured: true,
      connected: !!data?.credential,
      workspace: data?.workspace,
      project: data?.project,
      email: data?.email,
      synced: data?.synced,
      problem: data?.problem,
      busy: !!data?.lease && Date.parse(data.until_at) > Date.now(),
    });
  } catch {
    return reply({ error: "Google sync is temporarily unavailable." }, 503);
  }
}
