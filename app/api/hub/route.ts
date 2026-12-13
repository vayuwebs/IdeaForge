import { after, NextResponse } from "next/server";
import { configured, runSync } from "@/lib/hub/google-server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase-admin";
import {
  change,
  command,
  createSpace,
  visible,
  type Workspace,
} from "@/lib/hub/model";
import { rulesSchema } from "@/lib/hub/inbox";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
function reply(value: unknown, status = 200) {
  return NextResponse.json(value, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
const conflict = () =>
  reply(
    {
      error:
        "Someone changed this workspace. Close the editor, refresh, and reopen it before saving.",
    },
    409,
  );
const requestBody = z.object({
  workspace: z.string().uuid().optional(),
  version: z.number().int().optional(),
  action: command,
});

async function handle(request: Request) {
  try {
    const dbSession = await createClient();
    const {
      data: { user: account },
    } = await dbSession.auth.getUser();
    if (!account) return reply({ error: "Sign in to continue." }, 401);
    if (!account.email || !account.email_confirmed_at)
      return reply(
        { error: "Confirm your email before opening a workspace." },
        403,
      );
    const user = {
      id: account.id,
      email: account.email.toLowerCase(),
      name: String(
        account.user_metadata?.full_name || account.email.split("@")[0],
      ).slice(0, 100),
    };
    const db = createAdminClient();
    const params = new URL(request.url).searchParams;
    const posting = request.method === "POST";
    if (
      posting &&
      !request.headers.get("content-type")?.startsWith("application/json")
    )
      return reply({ error: "Expected JSON" }, 415);
    if (params.has("rules")) {
      if (posting) {
        const settings = rulesSchema.parse(await request.json());
        await db
          .from("hub_preferences")
          .upsert({ id: user.id, settings })
          .throwOnError();
        return reply(settings);
      }
      const { data } = await db
        .from("hub_preferences")
        .select("settings")
        .eq("id", user.id)
        .maybeSingle()
        .throwOnError();
      return reply(data?.settings || null);
    }
    const body = posting ? requestBody.parse(await request.json()) : null;
    const target = posting ? body?.workspace : params.get("workspace");
    if (!target && !body) {
      const { data } = await db
        .rpc("hub_directory", { actor: user.id, address: user.email })
        .throwOnError();
      return reply({ ...data, user });
    }
    let old: Workspace | undefined;
    if (target) {
      const args = {
        target: z.string().uuid().parse(target),
        actor: user.id,
        address: body?.action.type === "respond" ? user.email : "",
      };
      const snapshot = await db.rpc("hub_snapshot_v2", args);
      // Existing databases may still be on v1 during rollout. They cannot
      // protect private tasks from older deployments, so fail closed on those writes.
      const legacy = snapshot.error?.code === "PGRST202";
      if (
        legacy &&
        body?.action.type === "save" &&
        body.action.item.kind === "task" &&
        body.action.item.visibility &&
        body.action.item.visibility !== "project"
      )
        return reply(
          {
            error:
              "Private and selected sharing need the workspace database upgrade. This task was not saved.",
          },
          503,
        );
      const { data, error } = legacy
        ? await db.rpc("hub_snapshot", args)
        : snapshot;
      if (error) throw error;
      if (!data) return reply({ error: "Workspace unavailable." }, 403);
      old = data as Workspace;
      if (!body) return reply(visible(old, user));
      if (body.version !== old.version) return conflict();
    }

    const action = body?.action;
    if (!action || (action.type === "create") === Boolean(target))
      return reply({ error: "Invalid workspace change." }, 400);
    let next: Workspace;
    try {
      next =
        action.type === "create"
          ? createSpace(user, action.name)
          : change(old!, user, action);
    } catch (error) {
      return reply({ error: (error as Error).message }, 403);
    }
    const { items, version, ...metadata } = next;
    const previous = new Map(old?.items.map((item) => [item.id, item]));
    const changed = items.filter((item) => {
      const before = previous.get(item.id);
      previous.delete(item.id);
      return JSON.stringify(before) !== JSON.stringify(item);
    });
    const { data: committed } = await db
      .rpc("hub_commit", {
        target: next.id,
        expected: version - 1,
        metadata,
        changed,
        removed: Array.from(previous.keys()),
      })
      .throwOnError();
    if (!committed) return conflict();
    const assignee =
      action.type === "review"
        ? changed.find((i) => i.id === action.id)
        : action.type === "save"
          ? action.item
          : null;
    if (assignee?.kind === "task" && assignee.assigned && configured()) {
      const accountId = assignee.assigned;
      // The committed workspace remains authoritative even if Google is
      // temporarily unavailable. The scheduled worker also retries missed writes.
      after(async () => {
        await runSync(accountId, next.id).catch(() => undefined);
      });
    }
    return reply(
      next.members.some((m) => m.id === user.id) ? visible(next, user) : null,
    );
  } catch (error) {
    if (error instanceof z.ZodError)
      return reply({ error: error.issues[0].message }, 400);
    if (error instanceof SyntaxError)
      return reply({ error: "Invalid request." }, 400);
    return reply(
      {
        error:
          "Workspace storage is unavailable. Check the Supabase connection and project workspace migration.",
      },
      503,
    );
  }
}
export const GET = handle;
export const POST = handle;
