import { z } from "zod";
import { blocked, nextOccurrence, validateDependencies } from "./workflow.ts";

export const stages = ["To do", "In progress", "In review", "Done"] as const;
export const priorities = ["Low", "Medium", "High", "Urgent"] as const;
export const colors = [
  "#7256da",
  "#238879",
  "#d77236",
  "#3976ca",
  "#ca5482",
  "#867443",
];
const id = z.string().uuid();
const label = z.string().trim().min(1).max(200);
const description = z.string().max(30000);
const day = z.iso.date();
const role = z.enum(["admin", "member", "viewer"]);
const projectFields = {
  lead: id.nullable().optional(),
  deadline: day.nullable().optional(),
  milestone: z.string().trim().max(120).optional(),
  name: label,
  description,
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  people: z.array(id),
  sharedLedger: z.boolean(),
  archived: z.boolean(),
};
const itemFields = { project: id, title: label, description };
export const entry = z.discriminatedUnion("kind", [
  z.object({
    ...itemFields,
    kind: z.literal("task"),
    stage: z.enum(stages),
    priority: z.enum(priorities),
    assigned: id.nullable(),
    visibility: z.enum(["project", "private", "selected"]).optional(),
    audience: z.array(id).max(500).optional(),
    due: day.nullable(),
    repeat: z.enum(["weekly", "monthly", "yearly"]).nullable().optional(),
    reviewer: id.nullable().optional(),
    dependsOn: z.array(id).max(50).optional(),
    checklist: z.array(z.object({ text: label, done: z.boolean() })).max(100),
  }),
  z.object({ ...itemFields, kind: z.literal("topic") }),
  z.object({
    ...itemFields,
    kind: z.literal("expense"),
    amount: z.number().int().positive().max(999999999999),
    currency: z.string().regex(/^[A-Z]{3}$/),
    date: day,
    category: label,
    income: z.boolean(),
  }),
]);
export const command = z.discriminatedUnion("type", [
  z.object({ type: z.literal("create"), name: label }),
  z.object({ type: z.literal("rename"), name: label }),
  z.object({ type: z.literal("project"), id: id.optional(), ...projectFields }),
  z.object({ type: z.literal("save"), id: id.optional(), item: entry }),
  z.object({
    type: z.literal("review"),
    id,
    approve: z.boolean(),
    note: z.string().trim().max(2000).optional(),
  }),
  z.object({
    type: z.literal("comment"),
    id,
    mentions: z.array(id).max(30).optional(),
    text: z.string().trim().min(1).max(4000),
  }),
  z.object({ type: z.literal("delete"), id }),
  z.object({
    type: z.literal("invite"),
    email: z.string().trim().toLowerCase().email(),
    role,
    projects: z.array(id),
  }),
  z.object({ type: z.literal("revoke"), id }),
  z.object({ type: z.literal("respond"), id, accept: z.boolean() }),
  z.object({
    type: z.literal("person"),
    id,
    role: role.nullable(),
    projects: z.array(id),
  }),
  z.object({ type: z.literal("transfer"), id }),
]);
export type Action = z.infer<typeof command>;
export type Identity = { id: string; email: string; name: string };
export type Role = "owner" | z.infer<typeof role>;
export type Member = Identity & { role: Role };
export type Project = Omit<
  Extract<Action, { type: "project" }>,
  "type" | "id"
> & { id: string };
export type Invite = {
  id: string;
  email: string;
  role: Exclude<Role, "owner">;
  projects: string[];
  expires: string;
};
export type Entry = z.infer<typeof entry>;
export type Item = Entry & {
  id: string;
  author: string;
  updated: string;
  comments: {
    name: string;
    author: string;
    text: string;
    at: string;
    mentions?: string[];
  }[];
  assignedAt?: string;
  assignedBy?: string;
  reviewAt?: string;
  repeated?: boolean;
  anchor?: string;
};
export type Task = Extract<Item, { kind: "task" }>;
export type Workspace = {
  id: string;
  name: string;
  version: number;
  members: Member[];
  projects: Project[];
  items: Item[];
  invites: Invite[];
};
export type Directory = {
  user: Identity;
  workspaces: { id: string; name: string }[];
  invitations: {
    id: string;
    workspace: string;
    name: string;
    version: number;
    role: Role;
    expires: string;
  }[];
};
export function manages(person?: Member) {
  return person?.role === "owner" || person?.role === "admin";
}
export function belongs(project: Project, person: Member) {
  return manages(person) || project.people.includes(person.id);
}
export function canAssign(project: Project, person: Member) {
  return belongs(project, person) && person.role !== "viewer";
}

function requireRule(
  ok: unknown,
  message = "You do not have permission for this change.",
): asserts ok {
  if (!ok) throw new Error(message);
}

export function canReadTask(task: Task, person: Member, project: Project) {
  return (
    belongs(project, person) &&
    (!task.visibility ||
      task.visibility === "project" ||
      task.author === person.id ||
      (task.visibility === "selected" && !!task.audience?.includes(person.id)))
  );
}

export function visible(space: Workspace, user: Identity): Workspace {
  const me = space.members.find((m) => m.id === user.id);
  requireRule(me);
  const admin = manages(me);
  const projects = space.projects.filter((p) => belongs(p, me));
  const members = space.members.filter(
    (m) =>
      admin ||
      m.id === me.id ||
      manages(m) ||
      projects.some((p) => belongs(p, m)),
  );
  return {
    ...space,
    projects,
    members: members.map((m) => ({
      ...m,
      email: admin || m.id === me.id ? m.email : "",
    })),
    invites: admin ? space.invites : [],
    items: space.items.filter((i) =>
      projects.some(
        (p) =>
          p.id === i.project &&
          (i.kind !== "expense" || admin || p.sharedLedger) &&
          (i.kind !== "task" || canReadTask(i, me, p)),
      ),
    ),
  };
}

export function createSpace(user: Identity, name: string): Workspace {
  return {
    id: crypto.randomUUID(),
    name: label.parse(name),
    version: 1,
    members: [{ ...user, role: "owner" }],
    items: [],
    projects: [],
    invites: [],
  };
}

function clearInvalidAssignments(space: Workspace) {
  for (const p of space.projects) {
    if (
      p.lead &&
      !space.members.some((m) => m.id === p.lead && canAssign(p, m))
    )
      p.lead = null;
  }
  for (const item of space.items) {
    if (item.kind !== "task") continue;
    const project = space.projects.find((p) => p.id === item.project)!;
    if (item.audience)
      item.audience = item.audience.filter((uid) =>
        space.members.some((m) => m.id === uid && belongs(project, m)),
      );
    if (
      item.reviewer &&
      !space.members.some(
        (m) => m.id === item.reviewer && canAssign(project, m),
      )
    ) {
      item.reviewer = null;
      if (item.stage === "In review") item.stage = "In progress";
      item.updated = new Date().toISOString();
    }
    if (item.visibility === "selected" && !item.audience?.length)
      item.visibility = "private";
    if (!item.assigned) continue;
    if (
      !space.members.some(
        (m) => m.id === item.assigned && canAssign(project, m),
      )
    ) {
      item.assigned = null;
      item.updated = new Date().toISOString();
    }
  }
}

export function change(
  original: Workspace,
  user: Identity,
  input: Action,
): Workspace {
  const action = command.parse(input);
  const space = structuredClone(original);
  space.version++;
  const me = space.members.find((m) => m.id === user.id);
  const now = new Date().toISOString();
  space.invites = space.invites.filter((i) => i.expires > now);
  if (action.type === "respond") {
    const invite = space.invites.find(
      (i) => i.id === action.id && i.email === user.email,
    );
    requireRule(invite, "Invitation expired or revoked.");
    space.invites = space.invites.filter((i) => i.id !== action.id);
    if (action.accept && !me) {
      space.members.push({ ...user, role: invite.role });
      for (const p of space.projects)
        if (invite.projects.includes(p.id)) p.people.push(user.id);
    }
    return space;
  }
  requireRule(me);
  const admin = manages(me);
  if (
    action.type === "save" ||
    action.type === "review" ||
    action.type === "comment" ||
    action.type === "delete"
  ) {
    const existing = space.items.find((i) => i.id === action.id);
    requireRule(!action.id || existing, "Item no longer available.");
    const record = action.type === "save" ? action.item : existing!;
    const project = space.projects.find((p) => p.id === record.project);
    requireRule(
      project &&
        !project.archived &&
        belongs(project, me) &&
        me.role !== "viewer",
    );
    requireRule(
      !existing ||
        (existing.kind === record.kind && existing.project === project.id),
    );
    requireRule(record.kind !== "expense" || admin || project.sharedLedger);
    if (existing?.kind === "task")
      requireRule(canReadTask(existing, me, project));
    if (action.type === "review") {
      requireRule(
        existing?.kind === "task" &&
          existing.stage === "In review" &&
          existing.reviewer === me.id &&
          existing.assigned !== me.id,
        "Only the named reviewer can decide this request.",
      );
      requireRule(
        !action.approve || !blocked(existing, space.items),
        "Finish the prerequisites first.",
      );
      requireRule(
        action.approve || action.note,
        "Explain what needs to change.",
      );
      existing.stage = action.approve ? "Done" : "In progress";
      existing.updated = now;
      existing.comments.push({
        name: user.name,
        author: user.id,
        at: now,
        text:
          (action.approve ? "Approved" : "Changes requested") +
          (action.note ? " · " + action.note : ""),
      });
      const followUp = nextOccurrence(existing);
      if (followUp) space.items.unshift(followUp);
    } else if (action.type === "comment") {
      const mentions = [...new Set(action.mentions || [])];
      requireRule(
        mentions.every((uid) =>
          space.members.some(
            (m) =>
              m.id === uid &&
              belongs(project, m) &&
              (record.kind !== "task" ||
                canReadTask(existing as Task, m, project)) &&
              (record.kind !== "expense" || project.sharedLedger || manages(m)),
          ),
        ),
        "Mention someone who can see this item.",
      );
      existing!.comments.push({
        name: user.name,
        author: user.id,
        text: action.text,
        mentions,
        at: now,
      });
      existing!.updated = now;
    } else if (action.type === "delete") {
      requireRule(admin || existing!.author === user.id);
      requireRule(
        !space.items.some(
          (i) => i.kind === "task" && i.dependsOn?.includes(action.id),
        ),
        "Remove this prerequisite from dependent tasks first.",
      );
      space.items = space.items.filter((i) => i.id !== action.id);
    } else {
      if (action.item.kind === "task") {
        const task = action.item;
        const prior = existing?.kind === "task" ? existing : undefined;
        const author = prior?.author || user.id;
        if (task.repeat === undefined) task.repeat = prior?.repeat ?? null;
        if (task.reviewer === undefined)
          task.reviewer = prior?.reviewer ?? null;
        task.dependsOn = [
          ...new Set(task.dependsOn ?? prior?.dependsOn ?? []),
        ].sort();
        if (prior && author !== user.id && !admin) {
          requireRule(
            task.reviewer === (prior.reviewer ?? null) &&
              task.repeat === (prior.repeat ?? null) &&
              JSON.stringify(task.dependsOn) ===
                JSON.stringify(prior.dependsOn ?? []),
            "Only the creator or a project administrator can edit workflow settings.",
          );
        }
        requireRule(
          !task.repeat || task.due,
          "Set a due date for a repeating task.",
        );
        requireRule(
          !task.repeat || !prior?.repeated || task.repeat === prior.repeat,
          "Edit the next occurrence to change this series.",
        );
        validateDependencies(
          space.items,
          prior?.id,
          task.project,
          task.dependsOn,
        );
        task.visibility ??= prior?.visibility || "project";
        task.audience =
          task.visibility === "selected"
            ? [...new Set(task.audience ?? prior?.audience ?? [])]
                .filter((uid) => uid !== author)
                .sort()
            : [];
        if (prior && author !== user.id) {
          requireRule(
            task.visibility === (prior.visibility || "project") &&
              JSON.stringify(task.audience) ===
                JSON.stringify(prior.audience || []),
            "Only the creator can change task visibility.",
          );
        }
        if (task.visibility === "private")
          requireRule(
            !task.assigned || task.assigned === author,
            "Private tasks can only be assigned to their creator.",
          );
        if (task.visibility !== "project" && prior)
          requireRule(
            !space.items.some(
              (i) => i.kind === "task" && i.dependsOn?.includes(prior.id),
            ),
            "Remove links to this prerequisite before restricting visibility.",
          );
        if (task.reviewer) {
          requireRule(
            task.reviewer !== task.assigned &&
              space.members.some(
                (m) =>
                  m.id === task.reviewer &&
                  canAssign(project, m) &&
                  (task.visibility === "project" ||
                    m.id === author ||
                    task.audience?.includes(m.id)),
              ),
            "Choose a reviewer who can see this task and is not the assignee.",
          );
        }
        if (task.stage === "Done" && prior?.stage !== "Done")
          requireRule(
            !task.reviewer && !prior?.reviewer,
            "Send this task to In review for approval.",
          );
        if (
          task.stage !== "To do" &&
          (task.stage !== prior?.stage ||
            JSON.stringify(task.dependsOn) !==
              JSON.stringify(prior?.dependsOn ?? []))
        )
          requireRule(
            !blocked(task, space.items),
            "Finish the prerequisites first.",
          );
        if (task.visibility === "selected") {
          requireRule(
            task.audience.length &&
              task.audience.every((uid) =>
                space.members.some((m) => m.id === uid && belongs(project, m)),
              ),
            "Select at least one other project member.",
          );
          requireRule(
            !task.assigned ||
              task.assigned === author ||
              task.audience.includes(task.assigned),
            "Include the assignee in the selected people.",
          );
        }
      }
      if (record.kind === "task" && record.assigned)
        requireRule(
          space.members.some(
            (m) => m.id === record.assigned && canAssign(project, m),
          ),
          "Select an active project member.",
        );
      if (record.kind === "expense" && existing)
        requireRule(admin || existing.author === user.id);
      const item: Item = {
        ...action.item,
        id: existing?.id || crypto.randomUUID(),
        author: existing?.author || user.id,
        updated: now,
        comments: existing?.comments || [],
      };
      if (item.kind === "task") {
        const prior = existing?.kind === "task" ? existing : undefined;
        item.assignedAt =
          prior && prior.assigned === item.assigned
            ? (prior.assignedAt ?? prior.updated)
            : now;
        item.assignedBy =
          prior && prior.assigned === item.assigned
            ? (prior.assignedBy ?? prior.author)
            : user.id;
        if (item.stage === "In review")
          item.reviewAt =
            prior?.stage === "In review" && prior.reviewer === item.reviewer
              ? (prior.reviewAt ?? prior.updated)
              : now;
        if (prior?.repeated) item.repeated = true;
        if (
          prior?.anchor &&
          item.due === prior.due &&
          item.repeat === prior.repeat
        )
          item.anchor = prior.anchor;
        if (prior?.stage !== "Done") {
          const followUp = nextOccurrence(item);
          if (followUp) space.items.unshift(followUp);
        }
      }
      space.items = [item, ...space.items.filter((i) => i.id !== item.id)];
    }
    return space;
  }

  requireRule(admin);
  if (action.type === "project") {
    const { type, id, ...fields } = action;
    requireRule(!id || space.projects.some((p) => p.id === id));
    requireRule(
      fields.people.every((uid) => space.members.some((m) => m.id === uid)),
    );
    const project = {
      ...fields,
      people: Array.from(new Set(fields.people)),
      id: id || crypto.randomUUID(),
    };
    requireRule(
      !project.lead ||
        space.members.some(
          (m) => m.id === project.lead && canAssign(project, m),
        ),
      "Select a project lead with edit access to the project.",
    );
    space.projects = id
      ? space.projects.map((p) => (p.id === id ? project : p))
      : [...space.projects, project];
    clearInvalidAssignments(space);
  } else if (action.type === "rename") {
    space.name = action.name;
  } else if (action.type === "invite" || action.type === "person") {
    requireRule(action.role !== "admin" || me.role === "owner");
    requireRule(
      action.projects.every((pid) => space.projects.some((p) => p.id === pid)),
    );
    if (action.type === "invite") {
      requireRule(
        !space.members.some((m) => m.email === action.email),
        "Already a member. Edit project access in People.",
      );
      requireRule(
        !space.invites.some((i) => i.email === action.email),
        "An invitation is already pending.",
      );
      space.invites.push({
        email: action.email,
        role: action.role,
        projects: action.projects,
        id: crypto.randomUUID(),
        expires: new Date(Date.now() + 7 * 86400000).toISOString(),
      });
    } else {
      const target = space.members.find((m) => m.id === action.id);
      requireRule(
        target &&
          target.role !== "owner" &&
          (target.role !== "admin" || me.role === "owner"),
      );
      if (action.role) target.role = action.role;
      else space.members = space.members.filter((m) => m.id !== action.id);
      for (const p of space.projects) {
        p.people = p.people.filter((uid) => uid !== action.id);
        if (action.role && action.projects.includes(p.id))
          p.people.push(action.id);
      }
      space.invites = space.invites.filter((i) => i.email !== target.email);
      clearInvalidAssignments(space);
    }
  } else if (action.type === "transfer") {
    const target = space.members.find((m) => m.id === action.id);
    requireRule(me.role === "owner" && target && target.id !== me.id);
    target.role = "owner";
    me.role = "admin";
  } else if (action.type === "revoke") {
    space.invites = space.invites.filter((i) => i.id !== action.id);
  } else throw new Error("Unsupported change");
  return space;
}
