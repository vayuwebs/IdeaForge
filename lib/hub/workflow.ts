import type { Item, Task, Workspace, Project } from "./model";

export function blocked(task: { dependsOn?: string[] }, items: Item[]) {
  return !!task.dependsOn?.some(
    (id) =>
      !items.some(
        (i) => i.id === id && i.kind === "task" && i.stage === "Done",
      ),
  );
}

export function validateDependencies(
  items: Item[],
  self: string | undefined,
  project: string,
  ids: string[],
) {
  if (!ids.length) return;
  const allowed = new Map(
    items
      .filter(
        (t): t is Task =>
          t.kind === "task" &&
          t.project === project &&
          (!t.visibility || t.visibility === "project"),
      )
      .map((t) => [t.id, t]),
  );
  const pending = [...ids],
    seen = new Set<string>();
  while (pending.length) {
    const id = pending.pop()!;
    if (id === self)
      throw new Error(
        "A task cannot depend on itself, even through another task.",
      );
    if (seen.has(id)) continue;
    seen.add(id);
    const next = allowed.get(id);
    if (!next) throw new Error("Choose a shared prerequisite in this project.");
    pending.push(...(next.dependsOn || []));
  }
}

// Use calendar dates in UTC so local daylight-saving changes never shift deadlines.
// Retain the intended day across February and short months.
export function nextDue(
  due: string,
  repeat: NonNullable<Task["repeat"]>,
  anchor = due,
) {
  const date = new Date(due + "T00:00:00Z");
  if (repeat === "weekly") date.setUTCDate(date.getUTCDate() + 7);
  else {
    date.setUTCMonth(date.getUTCMonth() + (repeat === "monthly" ? 1 : 12), 1);
    const last = new Date(date);
    last.setUTCMonth(last.getUTCMonth() + 1, 0);
    date.setUTCDate(Math.min(Number(anchor.slice(8)), last.getUTCDate()));
  }
  if (date.getUTCFullYear() > 9999)
    throw new Error("Choose an earlier repeat date.");
  return date.toISOString().slice(0, 10);
}

// Called on the new version inside the same atomic write as the completion.
export function nextOccurrence(finished: Task): Task | undefined {
  if (
    !finished.repeat ||
    finished.repeated ||
    !finished.due ||
    finished.stage !== "Done"
  )
    return;
  const due = nextDue(finished.due, finished.repeat, finished.anchor);
  finished.repeated = true;
  return {
    ...finished,
    id: crypto.randomUUID(),
    due,
    anchor: finished.anchor || finished.due,
    assignedAt: finished.updated,
    reviewAt: undefined,
    repeated: false,
    stage: "To do",
    checklist: finished.checklist.map((s) => ({ ...s, done: false })),
    comments: [],
    dependsOn: [],
  };
}

export function activeTasks(space: Workspace) {
  const projects = new Set(
    space.projects.filter((p) => !p.archived).map((p) => p.id),
  );
  return space.items.filter(
    (t): t is Task => t.kind === "task" && projects.has(t.project),
  );
}
export function teamTasks(space: Workspace) {
  return activeTasks(space).filter(
    (t) => !t.visibility || t.visibility === "project",
  );
}
export function mine(t: Task, user: string) {
  return (
    t.assigned === user ||
    (!t.assigned && t.visibility === "private" && t.author === user)
  );
}
export function health(project: Project, team: Task[], today: string) {
  const tasks = team.filter((t) => t.project === project.id);
  const open = tasks.filter((t) => t.stage !== "Done");
  const overdue = open.filter((t) => t.due && t.due < today);
  const waiting = open.filter((t) => blocked(t, tasks));
  const completed = tasks.length - open.length;
  const progress = tasks.length
    ? Math.round((completed * 100) / tasks.length)
    : 0;
  const status =
    tasks.length && !open.length
      ? "Complete"
      : project.deadline && project.deadline < today
        ? "Delayed"
        : !tasks.length
          ? "No shared tasks"
          : overdue.length || waiting.length
            ? "At risk"
            : "On track";
  return { status, tasks, open, overdue, waiting, completed, progress };
}

export type Notice = {
  key: string;
  item: Item;
  label: string;
  at: string;
  detail?: string;
};
// Always derive the feed from the current member's filtered snapshot.
// Revoking access removes both the item and its notifications.
export function notices(space: Workspace, user: string, today: string) {
  const result: Notice[] = [];
  const projects = new Set(
    space.projects.filter((p) => !p.archived).map((p) => p.id),
  );
  for (const item of space.items) {
    if (!projects.has(item.project)) continue;
    function add(id: string, label: string, at: string, detail?: string) {
      result.push({ key: item.id + "/" + id, item, label, at, detail });
    }
    const assigned = item.kind === "task" && item.assigned === user;
    if (item.kind === "task" && item.stage !== "Done") {
      if (assigned && (item.assignedBy ?? item.author) !== user) {
        const at = item.assignedAt || item.updated;
        add("assigned/" + at, "Assigned to you", at);
      }
      if (item.stage === "In review" && item.reviewer === user) {
        const at = item.reviewAt || item.updated;
        add("review/" + at, "Approval requested", at);
      }
      if (mine(item, user) && item.due && item.due <= today) {
        const late = item.due < today;
        add(
          "due/" + item.due + "/" + late,
          late ? "Overdue" : "Due today",
          today + "T00:00:00",
          item.due,
        );
      }
    }
    let subscribed =
      item.author === user ||
      assigned ||
      (item.kind === "task" && item.reviewer === user);
    for (const [index, c] of item.comments.entries()) {
      if (c.author === user) {
        subscribed = true;
        continue;
      }
      const mentioned = c.mentions?.includes(user);
      if (mentioned || subscribed)
        add(
          "comment/" + index + "/" + c.at,
          c.name + (mentioned ? " mentioned you" : " commented"),
          c.at,
          c.text,
        );
      if (mentioned) subscribed = true;
    }
  }
  return result.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}
