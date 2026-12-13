import { NextResponse, type NextRequest } from "next/server";
import {
  identity,
  configured,
  snapshot,
  destination,
  origin,
  callback,
  seal,
  unseal,
  exchange,
} from "@/lib/hub/google-server";
import { createAdminClient } from "@/lib/supabase-admin";
import { google, scopes } from "@/lib/hub/google";
export async function GET(request: NextRequest) {
  if (!configured())
    return new Response("Google sync is not configured.", { status: 503 });
  function finish(status: string) {
    const url = new URL("/workspace", origin());
    url.searchParams.set("view", "My tasks");
    url.searchParams.set("google", status);
    const res = NextResponse.redirect(url, 303);
    res.headers.set("Referrer-Policy", "no-referrer");
    res.headers.set("Cache-Control", "no-store");
    res.cookies.set("if-google", "", {
      path: "/api/google/callback",
      maxAge: 0,
    });
    return res;
  }
  try {
    const actor = await identity();
    const cookie = request.cookies.get("if-google")?.value;
    const params = request.nextUrl.searchParams;
    if (!actor || !cookie) return finish("expired");
    const { workspace, project, state, verifier, expires } = JSON.parse(
      unseal(cookie, "state:" + actor),
    );
    if (expires < Date.now() || state !== params.get("state"))
      return finish("expired");
    const code = params.get("code");
    if (!code) return finish("cancelled");
    if (!destination(await snapshot(actor, workspace), actor, project))
      return finish("project");
    const {
      session,
      scopes: granted,
      refresh,
    } = await exchange({
      grant_type: "authorization_code",
      code,
      redirect_uri: callback(),
      code_verifier: verifier,
    });
    if (
      !refresh ||
      ![scopes["Google Tasks"], scopes.Calendar].every((scope) =>
        granted.includes("https://www.googleapis.com/auth/" + scope),
      )
    )
      return finish("permissions");
    const profile = await google<{
      sub: string;
      email: string;
      email_verified: boolean;
    }>(session, "oauth2/v3/userinfo");
    if (!profile.sub || !profile.email_verified) return finish("permissions");
    const db = createAdminClient();
    const { data: prior } = await db
      .from("hub_google")
      .select("subject,workspace,credential")
      .eq("actor", actor)
      .maybeSingle()
      .throwOnError();
    const same =
      prior?.subject === profile.sub && prior?.workspace === workspace;
    if (prior?.credential && !same) return finish("disconnect");
    const fields = {
      workspace,
      project,
      subject: profile.sub,
      email: profile.email,
      credential: seal(refresh, "refresh:" + actor + ":" + profile.sub),
      next_run: new Date().toISOString(),
      problem: null,
      ...(!same ? { links: [], synced: null } : {}),
    };
    const change = prior
      ? db
          .from("hub_google")
          .update(fields)
          .eq("actor", actor)
          .eq("subject", prior.subject)
          .eq("workspace", prior.workspace)
          .lt("until_at", new Date().toISOString())
      : db.from("hub_google").insert({ ...fields, actor });
    const { data, error } = await change.select("actor").maybeSingle();
    if (error?.code === "23505") return finish("inuse");
    if (!data || error) return finish("retry");
    return finish("connected");
  } catch {
    return finish("retry");
  }
}
