import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  hkdfSync,
} from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase-admin";
import { canAssign, visible, type Workspace } from "./model";
import { allPages, google, type Session } from "./google";
import { reconcile, googleFields, type Remote, type Link } from "./reconcile";

export function configured() {
  return !!(
    process.env.GOOGLE_CLIENT_SECRET &&
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID &&
    process.env.NEXT_PUBLIC_APP_URL
  );
}
export function origin() {
  return new URL(process.env.NEXT_PUBLIC_APP_URL!).origin;
}
export const callback = () => origin() + "/api/google/callback";
export async function identity() {
  const {
    data: { user },
  } = await (await createClient()).auth.getUser();
  return user?.email_confirmed_at ? user.id : null;
}
export async function snapshot(actor: string, workspace: string) {
  const { data } = await createAdminClient()
    .rpc("hub_snapshot_v2", { target: workspace, actor, address: "" })
    .throwOnError();
  const space = data as Workspace | null;
  const me = space?.members.find((m) => m.id === actor);
  if (!space || !me || me.role === "viewer") return null;
  return visible(space, me);
}
export function destination(
  space: Workspace | null,
  actor: string,
  project: string,
) {
  const me = space?.members.find((m) => m.id === actor);
  return (
    me &&
    space?.projects.find(
      (p) => p.id === project && !p.archived && canAssign(p, me),
    )
  );
}
// Separate keys for OAuth state and refresh credentials, bound to the actor.
// Rotating the web client secret requires members to reconnect.
function key(context: string) {
  return Buffer.from(
    hkdfSync(
      "sha256",
      process.env.GOOGLE_CLIENT_SECRET!,
      process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID!,
      context,
      32,
    ),
  );
}
export function seal(value: string, context: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(context), iv);
  return Buffer.concat([
    iv,
    cipher.update(value, "utf8"),
    cipher.final(),
    cipher.getAuthTag(),
  ]).toString("base64url");
}
export function unseal(value: string, context: string) {
  const bytes = Buffer.from(value, "base64url");
  const cipher = createDecipheriv(
    "aes-256-gcm",
    key(context),
    bytes.subarray(0, 12),
  );
  cipher.setAuthTag(bytes.subarray(-16));
  return Buffer.concat([
    cipher.update(bytes.subarray(12, -16)),
    cipher.final(),
  ]).toString();
}
export async function exchange(fields: Record<string, string>) {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
    body: new URLSearchParams({
      ...fields,
      client_id: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  });
  const data = await response.json();
  if (!response.ok || !data.access_token)
    throw new Error(
      data.error === "invalid_grant" ? "invalid_grant" : "authorization",
    );
  return {
    session: {
      token: data.access_token,
      expires: Date.now() + data.expires_in * 1000,
      email: "",
    } as Session,
    refresh: data.refresh_token as string | undefined,
    scopes: String(data.scope).split(" "),
  };
}
type Connection = {
  actor: string;
  workspace: string;
  project: string;
  credential: string;
  subject: string;
  links: Link[];
};
export async function access(
  row: Pick<Connection, "actor" | "credential" | "subject">,
) {
  const refresh = unseal(
    row.credential,
    "refresh:" + row.actor + ":" + row.subject,
  );
  return (
    await exchange({ grant_type: "refresh_token", refresh_token: refresh })
  ).session;
}

export async function runSync(actor: string, workspace: string) {
  const db = createAdminClient();
  const lease = crypto.randomUUID();
  const start = Date.now();
  const { data } = await db
    .from("hub_google")
    .update({ lease, until_at: new Date(start + 90000).toISOString() })
    .eq("actor", actor)
    .eq("workspace", workspace)
    .not("credential", "is", null)
    .lt("until_at", new Date(start).toISOString())
    .select("*")
    .maybeSingle()
    .throwOnError();
  if (!data) return "busy";
  const row = data as Connection;
  let problem = "retry";
  try {
    const first = await snapshot(actor, workspace);
    if (!first) {
      problem = "membership";
      throw new Error();
    }
    if (!destination(first, actor, row.project)) {
      problem = "project";
      throw new Error();
    }
    const session = await access(row).catch((error) => {
      if (
        error.message === "invalid_grant" ||
        error.message?.includes("authenticate data")
      )
        problem = "reconnect";
      throw error;
    });
    const lists = await allPages<{ id: string }>(
      session,
      "tasks/v1/users/@me/lists?maxResults=100",
    );
    if (!lists.length) throw new Error();
    const path = (id: string) =>
      "tasks/v1/lists/" + encodeURIComponent(id) + "/tasks";
    const remote: Remote[] = [];
    for (const list of lists) {
      const tasks = await allPages<Remote>(
        session,
        path(list.id) +
          "?maxResults=100&showCompleted=true&showHidden=true&showDeleted=true&fields=nextPageToken,items(id,title,notes,due,status,etag,deleted)",
      );
      remote.push(...tasks.map((t) => ({ ...t, list: list.id })));
    }
    const space = await snapshot(actor, workspace);
    if (!space || !destination(space, actor, row.project)) throw new Error();
    let defaultId = "";
    const result = await reconcile(
      space,
      actor,
      row.project,
      row.links,
      remote,
      async (task, fields, existing) => {
        if (Date.now() - start > 43000) throw new Error();
        if (!existing && !defaultId)
          defaultId = (
            await google<{ id: string }>(
              session,
              "tasks/v1/users/@me/lists/@default",
            )
          ).id;
        const list = existing?.list || defaultId;
        const url =
          path(list) + (existing ? "/" + encodeURIComponent(existing.id) : "");
        const body = googleFields(task.id, fields, existing);
        const updated = await google<Remote>(
          session,
          url,
          existing ? "PATCH" : "POST",
          body,
          existing?.etag,
        );
        return { ...updated, list };
      },
    );
    const { data: ok } = await db
      .rpc("hub_sync_finish", {
        member_id: actor,
        lock_id: lease,
        expected: space.version,
        changes: result.changes,
        mapping: result.links,
      })
      .throwOnError();
    if (!ok) throw new Error();
    return "ok";
  } catch {
    await db
      .from("hub_google")
      .update({
        problem,
        lease: null,
        until_at: "-infinity",
        next_run: new Date(Date.now() + 240000).toISOString(),
        ...(["membership", "reconnect"].includes(problem)
          ? { credential: null }
          : {}),
      })
      .eq("actor", actor)
      .eq("lease", lease)
      .throwOnError();
    return problem;
  }
}
