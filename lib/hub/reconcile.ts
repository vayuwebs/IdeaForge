import type { Task, Workspace } from "./model";
import { blocked, nextOccurrence } from "./workflow.ts";

type Fields = { title: string; due: string | null; done: boolean };
export type Link = {
  local: string;
  list: string;
  remote: string;
  base: Fields;
  detached?: boolean;
};
export type Remote = {
  id: string;
  list: string;
  title?: string;
  due?: string;
  status?: string;
  deleted?: boolean;
  notes?: string;
  etag: string;
  updated?: string;
};
type Write = (task: Task, fields: Fields, existing?: Remote) => Promise<Remote>;
const localFields = (t: Task): Fields => ({
  title: t.title,
  due: t.due,
  done: t.stage === "Done",
});
function remoteFields(r: Remote): Fields {
  return {
    title: r.title?.trim().slice(0, 200) || "Untitled task",
    due: r.due?.slice(0, 10) || null,
    done: r.status === "completed",
  };
}
const changed = (a: Fields, b: Fields) =>
  a.title !== b.title || a.due !== b.due || a.done !== b.done;
export const marker = (id: string) => "IdeaForge task " + id;
const markerId = (task: Remote) =>
  task.notes?.match(/^IdeaForge task ([\da-f-]{36})$/m)?.[1];

// Patch only fields that changed. A status edit must never shorten a long
// Google title or replace an existing note, due time or completion timestamp.
export function googleFields(id: string, fields: Fields, existing?: Remote) {
  const before = existing && remoteFields(existing);
  return {
    ...(!existing ? { notes: marker(id) } : {}),
    ...(before?.title !== fields.title ? { title: fields.title } : {}),
    ...(before?.due !== fields.due
      ? { due: fields.due ? fields.due + "T00:00:00Z" : null }
      : {}),
    ...(before?.done !== fields.done
      ? { status: fields.done ? "completed" : "needsAction" }
      : {}),
  };
}

// Inputs are the member's already-authorized snapshot and all pages from
// their Google account. Never map personal notes onto shared descriptions.
export async function reconcile(
  space: Workspace,
  actor: string,
  project: string,
  previous: Link[],
  remote: Remote[],
  write: Write,
) {
  const now = new Date().toISOString();
  const changes: Task[] = [];
  const links = structuredClone(previous);
  const mapped = new Set(links.map((l) => l.remote));
  const tasks = space.items.filter(
    (t): t is Task =>
      t.kind === "task" &&
      t.assigned === actor &&
      space.projects.some((p) => p.id === t.project && !p.archived),
  );
  const byId = new Map(remote.filter((r) => !r.deleted).map((r) => [r.id, r]));
  const deleted = new Set(remote.filter((r) => r.deleted).map((r) => r.id));
  const active = new Map(links.map((l) => [l.local, l]));
  for (const task of tasks) {
    const local = localFields(task);
    let link = active.get(task.id);
    if (link?.detached) continue;
    // Legacy exports and retries after a successful Google insert but a
    // failed DB commit must not create a second copy.
    if (!link) {
      const found = remote.find(
        (r) => !r.deleted && !mapped.has(r.id) && markerId(r) === task.id,
      );
      if (!found && local.done) continue;
      const copy = found || (await write(task, local));
      link = {
        local: task.id,
        list: copy.list,
        remote: copy.id,
        base: found ? remoteFields(found) : local,
      };
      mapped.add(copy.id);
      links.push(link);
      if (!found) continue;
    }
    const copy = byId.get(link.remote);
    if (!copy) {
      if (deleted.has(link.remote)) link.detached = true;
      continue;
    }
    link.list = copy.list;
    const other = remoteFields(copy);
    // Three-way merge. A simultaneous edit to the same field keeps the
    // workspace value. Unrelated Google edits still flow back.
    const next: Fields = {
      title: local.title === link.base.title ? other.title : local.title,
      due: local.due === link.base.due ? other.due : local.due,
      done: local.done === link.base.done ? other.done : local.done,
    };
    const attempted = next.done && !local.done;
    const waiting = attempted && blocked(task, space.items);
    const submit =
      attempted && !waiting && !!task.reviewer && task.stage !== "In review";
    // Google can request a review, but cannot approve or bypass a blocker.
    if (attempted && (waiting || task.reviewer)) next.done = false;
    if (task.repeat && !next.due) next.due = local.due;
    if (changed(next, other)) await write(task, next, copy);
    if (changed(local, next) || submit) {
      const updated: Task = {
        ...task,
        title: next.title,
        due: next.due,
        updated: now,
        anchor: next.due === task.due ? task.anchor : undefined,
        reviewAt: submit ? now : task.reviewAt,
        stage: submit
          ? "In review"
          : next.done
            ? "Done"
            : local.done
              ? "To do"
              : task.stage,
      };
      changes.push(updated);
      if (!local.done) {
        const followUp = nextOccurrence(updated);
        if (followUp) changes.push(followUp);
      }
    }
    link.base = next;
  }
  for (const r of remote) {
    if (
      mapped.has(r.id) ||
      r.deleted ||
      markerId(r) ||
      r.status === "completed"
    )
      continue;
    const base = remoteFields(r);
    const id = crypto.randomUUID();
    changes.push({
      kind: "task",
      id,
      project,
      title: base.title,
      description: "",
      author: actor,
      assigned: actor,
      visibility: "private",
      audience: [],
      stage: "To do",
      priority: "Medium",
      checklist: [],
      comments: [],
      updated: now,
      due: base.due,
    });
    links.push({ local: id, list: r.list, remote: r.id, base });
    mapped.add(r.id);
  }
  return { changes, links };
}
