"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { X, Trash2, Plus, Check, Send } from "lucide-react";
import {
  colors,
  manages,
  belongs,
  canAssign,
  canReadTask,
  priorities,
  stages,
  type Member,
  type Workspace,
  type Project,
  type Item,
  type Action,
  type Entry,
  type Task,
} from "@/lib/hub/model";
import { dateKey } from "@/lib/hub/client";
import { blocked } from "@/lib/hub/workflow";

export type Save = (action: Action, stay?: boolean) => Promise<boolean>;
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      aria-label={title}
    >
      <div className="modalHead">
        <h2>{title}</h2>
        <button
          type="button"
          aria-label="Close"
          className="icon"
          onClick={close}
        >
          <X />
        </button>
      </div>
      <div className="modalBody">{children}</div>
    </dialog>
  );
}
export function text(form: FormData, key: string) {
  return String(form.get(key) || "").trim();
}
function Checks({
  options,
  values,
}: {
  options: { id: string; name: string }[];
  values: string[];
}) {
  return (
    <div className="choices">
      {options.map((o) => (
        <label className="row" key={o.id}>
          <input
            type="checkbox"
            name="choices"
            value={o.id}
            defaultChecked={values.includes(o.id)}
          />
          {o.name}
        </label>
      ))}
    </div>
  );
}
export function ProjectEditor({
  space,
  project,
  save,
}: {
  space: Workspace;
  project?: Project;
  save: Save;
}) {
  const [color, setColor] = useState(
    project?.color || colors[space.projects.length % colors.length],
  );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        save({
          type: "project",
          id: project?.id,
          name: text(f, "name"),
          description: text(f, "details"),
          lead: text(f, "lead") || null,
          deadline: text(f, "deadline") || null,
          milestone: text(f, "milestone"),
          color,
          archived: f.has("archived"),
          people: f.getAll("choices").map(String),
          sharedLedger: f.has("shared"),
        });
      }}
    >
      <label>
        Project name
        <input
          required
          name="name"
          defaultValue={project?.name}
          maxLength={200}
        />
      </label>
      <label>
        Description
        <textarea name="details" defaultValue={project?.description} />
      </label>
      <div className="formGrid">
        <label>
          Project lead
          <select name="lead" defaultValue={project?.lead || ""}>
            <option value="">Unassigned</option>
            {space.members
              .filter((m) => m.role !== "viewer")
              .map((m) => (
                <option value={m.id} key={m.id}>
                  {m.name}
                </option>
              ))}
          </select>
        </label>
        <label>
          Project deadline
          <input
            type="date"
            name="deadline"
            defaultValue={project?.deadline || ""}
          />
        </label>
      </div>
      <label>
        Next milestone
        <input
          name="milestone"
          maxLength={120}
          placeholder="e.g. Share prototype for review"
          defaultValue={project?.milestone}
        />
      </label>
      <div className="row">
        {colors.map((c) => (
          <button
            type="button"
            aria-label={"Project color " + c}
            key={c}
            className="swatch"
            style={{ background: c }}
            onClick={() => setColor(c)}
          >
            {color === c && <Check />}
          </button>
        ))}
      </div>
      <b>Project members</b>
      <p>
        Owners and admins have access to every project. Removing access clears
        open and completed assignments.
      </p>
      <Checks
        options={space.members.filter((m) => !manages(m))}
        values={project?.people || []}
      />
      <label className="row">
        <input
          type="checkbox"
          name="shared"
          defaultChecked={project?.sharedLedger}
        />
        Share expenses with project members and viewers
      </label>
      {project && (
        <label className="row">
          <input
            type="checkbox"
            name="archived"
            defaultChecked={project.archived}
          />
          Archive project and make it read-only
        </label>
      )}
      <button className="btn primary">
        {project ? "Save project" : "Create project"}
      </button>
    </form>
  );
}
export function PersonEditor({
  space,
  person,
  me,
  pid,
  save,
}: {
  space: Workspace;
  person?: Member;
  me: Member;
  pid: string;
  save: Save;
}) {
  const [role, setRole] = useState<"member" | "viewer" | "admin">(
    person?.role === "owner" ? "member" : person?.role || "member",
  );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget),
          projects = f.getAll("choices").map(String);
        save(
          person
            ? { type: "person", id: person.id, role, projects }
            : { type: "invite", email: text(f, "email"), role, projects },
        );
      }}
    >
      {person ? (
        <h3>{person.name}</h3>
      ) : (
        <label>
          Email address
          <input
            name="email"
            type="email"
            required
            placeholder="teammate@example.com"
          />
        </label>
      )}
      <label>
        Workspace role
        <select
          value={role}
          onChange={(e) => setRole(e.target.value as typeof role)}
        >
          <option value="member">Member · work in selected projects</option>
          <option value="viewer">Viewer · read only</option>
          {me.role === "owner" && (
            <option value="admin">
              Admin · manage all projects and expenses
            </option>
          )}
        </select>
      </label>
      {role !== "admin" && (
        <>
          <b>Project access</b>
          <Checks
            options={space.projects}
            values={
              person
                ? space.projects
                    .filter((p) => p.people.includes(person.id))
                    .map((p) => p.id)
                : [pid]
            }
          />
        </>
      )}
      <p>
        {person
          ? "Losing edit access clears affected task assignments."
          : "Valid for 7 days. Share the sign-in link after creating the invitation. The recipient must confirm this email and accept in IdeaForge."}
      </p>
      <button className="btn primary">
        {person ? "Save access" : "Create invitation"}
      </button>
      {person && (
        <div className="row wrap">
          <button
            className="btn danger"
            type="button"
            onClick={() =>
              confirm("Remove this member and clear all their assignments?") &&
              save({ type: "person", role: null, id: person.id, projects: [] })
            }
          >
            Remove member
          </button>
          {me.role === "owner" && (
            <button
              className="btn"
              type="button"
              onClick={() =>
                confirm(
                  "Transfer ownership to " +
                    person.name +
                    "? You will become an admin.",
                ) && save({ type: "transfer", id: person.id })
              }
            >
              Transfer ownership
            </button>
          )}
        </div>
      )}
    </form>
  );
}

export type Draft = {
  kind: Item["kind"];
  id?: string;
  stage?: Task["stage"];
  title?: string;
  due?: string;
  description?: string;
};
export function ItemEditor({
  draft,
  space,
  me,
  pid,
  save,
}: {
  draft: Draft;
  space: Workspace;
  me: Member;
  pid: string;
  save: Save;
}) {
  const existing = space.items.find((i) => i.id === draft.id);
  const task = existing?.kind === "task" ? existing : undefined;
  const bill = existing?.kind === "expense" ? existing : undefined;
  const projects = space.projects.filter(
    (p) =>
      (!p.archived || p.id === existing?.project) &&
      (draft.kind !== "expense" || p.sharedLedger || manages(me)),
  );
  const [selected, setSelected] = useState(
    existing?.project || pid || projects[0]?.id,
  );
  const [checklist, setChecklist] = useState(task?.checklist || []);
  const [visibility, setVisibility] = useState(task?.visibility || "project");
  const [audience, setAudience] = useState(task?.audience || []);
  const [assignee, setAssignee] = useState(task ? task.assigned || "" : me.id);
  const [reviewer, setReviewer] = useState(task?.reviewer || "");
  const [repeat, setRepeat] = useState(task?.repeat || "");
  const [dependencies, setDependencies] = useState(task?.dependsOn || []);
  const [note, setNote] = useState("");
  const author = task?.author || me.id;
  const canShare = author === me.id;
  const project = projects.find((p) => p.id === selected);
  if (!project) return <p>Choose an active project with access first.</p>;
  const reviewers = space.members.filter(
    (m) =>
      m.id !== assignee &&
      canAssign(project, m) &&
      (visibility === "project" ||
        m.id === author ||
        (visibility === "selected" && audience.includes(m.id))),
  );
  const prerequisites = space.items.filter(
    (t): t is Task =>
      t.kind === "task" &&
      t.project === selected &&
      t.id !== task?.id &&
      (!t.visibility || t.visibility === "project"),
  );
  const mentionable = space.members.filter(
    (m) =>
      m.id !== me.id &&
      belongs(project, m) &&
      (!task || canReadTask(task, m, project)) &&
      (!bill || project.sharedLedger || manages(m)),
  );
  const editable =
    !project.archived &&
    me.role !== "viewer" &&
    (!bill || bill.author === me.id || manages(me));
  function submit(form: FormData) {
    const common = {
      title: text(form, "title"),
      description: text(form, "description"),
      project: selected,
    };
    let item: Entry;
    if (draft.kind === "task")
      item = {
        ...common,
        kind: "task",
        assigned: text(form, "person") || null,
        repeat: (repeat as Task["repeat"]) || null,
        reviewer: reviewer || null,
        dependsOn: dependencies,
        visibility,
        audience: visibility === "selected" ? audience : [],
        due: text(form, "due") || null,
        stage: text(form, "stage") as Task["stage"],
        priority: text(form, "priority") as Task["priority"],
        checklist,
      };
    else if (draft.kind === "expense")
      item = {
        ...common,
        kind: "expense",
        category: text(form, "category"),
        date: text(form, "date"),
        currency: text(form, "currency").toUpperCase(),
        amount: Math.round(Number(form.get("amount")) * 100),
        income: form.get("direction") === "Income",
      };
    else item = { ...common, kind: "topic" };
    save({ type: "save", id: existing?.id, item });
  }
  return (
    <>
      {editable && task?.reviewer === me.id && task.stage === "In review" && (
        <section className="panel stack reviewDecision">
          <h3>Review “{task.title}”</h3>
          <label>
            Review note
            <textarea
              value={note}
              maxLength={2000}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Required when requesting changes"
            />
          </label>
          <div className="row wrap">
            <button
              className="btn primary"
              disabled={blocked(task, space.items)}
              onClick={() =>
                save({ type: "review", id: task.id, approve: true, note })
              }
            >
              Approve & complete
            </button>
            <button
              disabled={!note.trim()}
              className="btn"
              onClick={() =>
                save({ type: "review", id: task.id, approve: false, note })
              }
            >
              Request changes
            </button>
          </div>
        </section>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit(new FormData(e.currentTarget));
        }}
      >
        <fieldset disabled={!editable}>
          <label>
            Title
            <input
              name="title"
              required
              defaultValue={existing?.title || draft.title}
              maxLength={200}
            />
          </label>
          <label>
            Project
            <select
              value={selected}
              disabled={!!existing}
              onChange={(e) => {
                setSelected(e.target.value);
                setAudience([]);
                setAssignee(me.id);
                setDependencies([]);
                setReviewer("");
              }}
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          {draft.kind === "task" && (
            <>
              <label>
                Who can see this task?
                <select
                  disabled={!canShare}
                  value={visibility}
                  onChange={(e) => {
                    const value = e.target.value as typeof visibility;
                    setVisibility(value);
                    if (value === "private" && assignee) setAssignee(author);
                    if (
                      value === "selected" &&
                      assignee &&
                      assignee !== author &&
                      !audience.includes(assignee)
                    )
                      setAudience([...audience, assignee]);
                  }}
                >
                  <option value="project">Everyone in this project</option>
                  <option value="private">Private · creator only</option>
                  <option value="selected">Selected people + creator</option>
                </select>
              </label>
              {visibility === "selected" && (
                <fieldset disabled={!canShare}>
                  <div className="choices">
                    {space.members
                      .filter((m) => m.id !== author && belongs(project, m))
                      .map((m) => (
                        <label className="row" key={m.id}>
                          <input
                            type="checkbox"
                            checked={audience.includes(m.id)}
                            onChange={(e) => {
                              setAudience(
                                e.target.checked
                                  ? [...audience, m.id]
                                  : audience.filter((uid) => uid !== m.id),
                              );
                              if (!e.target.checked && assignee === m.id)
                                setAssignee("");
                            }}
                          />
                          {m.name}
                          {m.role === "viewer" ? " · read only" : ""}
                        </label>
                      ))}
                  </div>
                  <p>
                    Select who can see this task before choosing an assignee.
                  </p>
                </fieldset>
              )}
              <div className="formGrid">
                <label>
                  Assignee
                  <select
                    key={selected}
                    name="person"
                    value={assignee}
                    onChange={(e) => setAssignee(e.target.value)}
                  >
                    <option value="">Unassigned</option>
                    {space.members
                      .filter(
                        (m) =>
                          canAssign(project, m) &&
                          (visibility === "project" ||
                            m.id === author ||
                            (visibility === "selected" &&
                              audience.includes(m.id))),
                      )
                      .map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                  </select>
                </label>
                <label>
                  Due date
                  <input
                    type="date"
                    name="due"
                    required={!!repeat}
                    defaultValue={task?.due || draft.due}
                  />
                </label>
                <label>
                  Status
                  <select
                    name="stage"
                    defaultValue={task?.stage || draft.stage}
                  >
                    {stages.map((s) => (
                      <option
                        key={s}
                        disabled={
                          s === "Done" && !!reviewer && task?.stage !== "Done"
                        }
                      >
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Priority
                  <select
                    name="priority"
                    defaultValue={task?.priority || "Medium"}
                  >
                    {priorities.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
              </div>
              <fieldset
                className="workflowFields"
                disabled={!canShare && !manages(me)}
              >
                <div className="formGrid">
                  <label>
                    Repeats
                    <select
                      disabled={!!task?.repeated}
                      value={repeat}
                      onChange={(e) =>
                        setRepeat(e.target.value as typeof repeat)
                      }
                    >
                      <option value="">Never</option>
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                      <option value="yearly">Yearly</option>
                    </select>
                  </label>
                  <label>
                    Approval by
                    <select
                      value={reviewer}
                      onChange={(e) => setReviewer(e.target.value)}
                    >
                      <option value="">No approval needed</option>
                      {reviewer &&
                        !reviewers.some((m) => m.id === reviewer) && (
                          <option disabled value={reviewer}>
                            Choose another reviewer
                          </option>
                        )}
                      {reviewers.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                {repeat && (
                  <p>
                    {task?.repeated
                      ? "Next occurrence already created. Edit that task to change the series."
                      : "Completing this task creates the next one based on its due date. Checklists reset and prerequisites apply to this occurrence only."}
                  </p>
                )}
                {reviewer && (
                  <p>
                    Set the status to In review to request approval. Completing
                    in Google also requests a review.
                  </p>
                )}
                <details open={dependencies.length > 0}>
                  <summary>
                    Prerequisites · {dependencies.length} selected
                  </summary>
                  <p>
                    Choose shared tasks in this project to finish before this
                    task can start.
                  </p>
                  <div className="choices dependencyList">
                    {prerequisites.map((t) => (
                      <label className="row" key={t.id}>
                        <input
                          type="checkbox"
                          checked={dependencies.includes(t.id)}
                          onChange={(e) =>
                            setDependencies(
                              e.target.checked
                                ? [...dependencies, t.id]
                                : dependencies.filter((id) => id !== t.id),
                            )
                          }
                        />
                        {t.title} · {t.stage}
                      </label>
                    ))}
                    {!prerequisites.length && <p>No other shared tasks yet.</p>}
                  </div>
                </details>
                {blocked({ dependsOn: dependencies }, space.items) && (
                  <p className="danger">
                    Blocked until the selected prerequisites are done.
                  </p>
                )}
              </fieldset>
              <p>
                {assignee
                  ? "Title, due date and completion sync to the assignee’s connected Google Tasks."
                  : "Unassigned tasks stay in IdeaForge with the visibility selected above."}
              </p>
            </>
          )}
          {draft.kind === "expense" && (
            <div className="formGrid">
              <label>
                Type
                <select
                  name="direction"
                  defaultValue={bill?.income ? "Income" : "Expense"}
                >
                  <option>Expense</option>
                  <option>Income</option>
                </select>
              </label>
              <label>
                Date
                <input
                  type="date"
                  required
                  name="date"
                  defaultValue={bill?.date || dateKey()}
                />
              </label>
              <label>
                Amount
                <input
                  type="number"
                  step=".01"
                  min=".01"
                  required
                  name="amount"
                  defaultValue={bill && bill.amount / 100}
                />
              </label>
              <label>
                Currency
                <input
                  required
                  pattern="[a-zA-Z]{3}"
                  name="currency"
                  defaultValue={bill?.currency || "INR"}
                />
              </label>
              <label>
                Category
                <input
                  name="category"
                  required
                  defaultValue={bill?.category || "General"}
                />
              </label>
            </div>
          )}
          <label>
            Description
            <textarea
              name="description"
              rows={draft.kind === "topic" ? 8 : 3}
              defaultValue={existing?.description || draft.description}
            />
          </label>
          {draft.kind === "task" && (
            <>
              {checklist.map((step, i) => (
                <div key={i} className="row">
                  <input
                    type="checkbox"
                    aria-label="Complete subtask"
                    checked={step.done}
                    onChange={(e) =>
                      setChecklist(
                        checklist.map((s, j) =>
                          j === i ? { ...s, done: e.target.checked } : s,
                        ),
                      )
                    }
                  />
                  <input
                    aria-label="Subtask"
                    required
                    maxLength={200}
                    value={step.text}
                    onChange={(e) =>
                      setChecklist(
                        checklist.map((s, j) =>
                          j === i ? { ...s, text: e.target.value } : s,
                        ),
                      )
                    }
                  />
                  <button
                    type="button"
                    aria-label="Remove subtask"
                    onClick={() =>
                      setChecklist(checklist.filter((_, j) => j !== i))
                    }
                  >
                    <X />
                  </button>
                </div>
              ))}
              {editable && (
                <button
                  type="button"
                  className="link row"
                  onClick={() =>
                    setChecklist([...checklist, { text: "", done: false }])
                  }
                >
                  <Plus />
                  Add subtask
                </button>
              )}
            </>
          )}
        </fieldset>
        {editable && (
          <div className="row between">
            <button className="btn primary">
              {existing ? "Save changes" : "Create " + draft.kind}
            </button>
            {existing && (existing.author === me.id || manages(me)) && (
              <button
                className="btn danger"
                type="button"
                onClick={() =>
                  confirm("Delete this item and its discussion?") &&
                  save({ type: "delete", id: existing.id })
                }
              >
                <Trash2 />
                Delete
              </button>
            )}
          </div>
        )}
      </form>
      {existing && (
        <section className="discussion">
          <h3>Discussion</h3>
          {existing.comments.map((c, i) => (
            <article key={i}>
              <b>{c.name}</b> <small>{new Date(c.at).toLocaleString()}</small>
              <p>
                {c.mentions?.map((uid) => (
                  <strong className="mention" key={uid}>
                    @
                    {space.members.find((m) => m.id === uid)?.name ||
                      "Former member"}{" "}
                  </strong>
                ))}
                {c.text}
              </p>
            </article>
          ))}
          {!project.archived && me.role !== "viewer" && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const f = e.currentTarget;
                if (
                  await save(
                    {
                      type: "comment",
                      id: existing.id,
                      text: text(new FormData(f), "comment"),
                      mentions: new FormData(f).getAll("mention").map(String),
                    },
                    true,
                  )
                )
                  f.reset();
              }}
            >
              {!!mentionable.length && (
                <details>
                  <summary className="link">@ Mention teammates</summary>
                  <div className="choices dependencyList">
                    {mentionable.map((m) => (
                      <label className="row" key={m.id}>
                        <input type="checkbox" name="mention" value={m.id} />
                        {m.name}
                      </label>
                    ))}
                  </div>
                </details>
              )}
              <div className="row">
                <input
                  aria-label="Comment"
                  name="comment"
                  placeholder="Write a comment…"
                  maxLength={4000}
                  required
                />
                <button className="btn" aria-label="Post comment">
                  <Send />
                </button>
              </div>
            </form>
          )}
        </section>
      )}
    </>
  );
}
