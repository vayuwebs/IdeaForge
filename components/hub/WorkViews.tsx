"use client";
import { useState } from "react";
import {
  Check,
  CalendarDays,
  MessageSquare,
  Plus,
  Columns3,
  List,
  SlidersHorizontal,
  ArrowUpDown,
  ListChecks,
  Download,
  UserRound,
  Settings2,
  Link2,
  Mail,
  MoreHorizontal,
} from "lucide-react";
import {
  stages,
  priorities,
  manages,
  belongs,
  type Member,
  type Project,
  type Workspace,
  type Task,
} from "@/lib/hub/model";
import { dateKey, money, shortDate } from "@/lib/hub/client";
import type { Draft, Save } from "./Editors";
import { blocked } from "@/lib/hub/workflow";

export function Avatar({ person }: { person?: Member }) {
  const name = person?.name || "";
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();
  return (
    <span
      className={"avatar a" + (name ? name.charCodeAt(0) % 6 : 6)}
      title={name || "Unassigned"}
    >
      {initials || <UserRound />}
    </span>
  );
}
export function Tag({ project }: { project: Project }) {
  return (
    <span
      className="tag"
      style={{ color: project.color, background: project.color + "12" }}
    >
      <i style={{ background: project.color }} />
      {project.name}
    </span>
  );
}
type Props = {
  space: Workspace;
  me: Member;
  pid: string;
  search: string;
  save: Save;
  open: (draft: Draft) => void;
  editable: boolean;
};

export function Board({
  space,
  me,
  pid,
  search,
  save,
  open,
  editable,
  mine,
}: Props & { mine: boolean }) {
  const [mode, setMode] = useState("Board");
  const [filter, setFilter] = useState("");
  const [assignee, setAssignee] = useState("");
  const [sort, setSort] = useState("Updated");
  const [drag, setDrag] = useState("");
  const projects = space.projects.filter((p) =>
    pid ? p.id === pid : !p.archived,
  );
  const tasks = space.items.filter(
    (i): i is Task =>
      i.kind === "task" &&
      projects.some((p) => p.id === i.project) &&
      (!mine ||
        i.assigned === me.id ||
        (!i.assigned && i.visibility === "private" && i.author === me.id)) &&
      (!assignee || (i.assigned || "none") === assignee) &&
      (!filter || filter === i.priority) &&
      i.title.toLowerCase().includes(search),
  );
  if (sort === "Due date")
    tasks.sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999"));
  if (sort === "Priority")
    tasks.sort(
      (a, b) => priorities.indexOf(b.priority) - priorities.indexOf(a.priority),
    );
  function move(task: Task, stage: Task["stage"]) {
    if (stage === "Done" && task.reviewer) {
      if (task.stage === "In review")
        return open({ kind: "task", id: task.id });
      stage = "In review";
    }
    if (editable && stage !== task.stage)
      save({ type: "save", id: task.id, item: { ...task, stage } });
  }
  return (
    <>
      <div className="toolbar row between wrap">
        <div className="segmented row">
          {["Board", "List"].map((m, i) => (
            <button
              className={mode === m ? "active" : ""}
              onClick={() => setMode(m)}
              key={m}
            >
              {i ? <List /> : <Columns3 />}
              {m}
            </button>
          ))}
        </div>
        <div className="row">
          <details>
            <summary className="btn">
              <SlidersHorizontal />
              Filter{filter || assignee ? " •" : ""}
            </summary>
            <div className="pop">
              <label>
                Priority
                <select
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                >
                  <option value="">All priorities</option>
                  {priorities.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              </label>
              {!mine && (
                <label>
                  Assignee
                  <select
                    value={assignee}
                    onChange={(e) => setAssignee(e.target.value)}
                  >
                    <option value="">Everyone</option>
                    <option value="none">Unassigned</option>
                    {space.members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <button
                className="link"
                onClick={() => {
                  setAssignee("");
                  setFilter("");
                }}
              >
                Clear filters
              </button>
            </div>
          </details>
          <label className="btn sort">
            <ArrowUpDown />
            <select
              aria-label="Sort tasks"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="Updated">Recently updated</option>
              <option>Priority</option>
              <option>Due date</option>
            </select>
          </label>
        </div>
      </div>
      <div className={mode === "Board" ? "board" : "taskList"}>
        {stages.map((stage, n) => {
          const group = tasks.filter((task) => task.stage === stage);
          const add = () => open({ kind: "task", stage });
          return (
            <section
              className={"lane s" + n}
              key={stage}
              onDragOver={(e) => {
                if (drag) e.preventDefault();
              }}
              onDrop={(e) => {
                e.preventDefault();
                const task = tasks.find((t) => t.id === drag);
                if (task) move(task, stage);
                setDrag("");
              }}
            >
              <div className="laneTitle row">
                <i className="stageMark">{n === 3 && <Check />}</i>
                {stage}
                <span>{group.length}</span>
                {editable && (
                  <button
                    className="icon push"
                    aria-label={"Create task in " + stage}
                    onClick={add}
                  >
                    <Plus />
                  </button>
                )}
              </div>
              {group.map((task) => (
                <article
                  className="task"
                  key={task.id}
                  draggable={editable}
                  onDragStart={(e) => {
                    setDrag(task.id);
                    e.dataTransfer.setData("text/plain", task.id);
                  }}
                  onDragEnd={() => setDrag("")}
                >
                  <button
                    className="openCard"
                    onClick={() => open({ kind: "task", id: task.id })}
                    aria-label={"Open " + task.title}
                  />
                  <div className="row between">
                    <Tag
                      project={projects.find((p) => p.id === task.project)!}
                    />
                    <MoreHorizontal className="muted" />
                  </div>
                  <div className="taskTitle row">
                    <button
                      disabled={!editable}
                      aria-label={
                        n === 3
                          ? "Reopen task"
                          : task.reviewer
                            ? task.stage === "In review"
                              ? "View approval"
                              : "Send for review"
                            : "Mark done"
                      }
                      className="complete"
                      onClick={() => move(task, n === 3 ? "To do" : "Done")}
                    >
                      {n === 3 && <Check />}
                    </button>
                    <b>{task.title}</b>
                  </div>
                  <div className="row meta">
                    {task.stage !== "Done" && blocked(task, space.items) && (
                      <span className="danger">Blocked</span>
                    )}
                    {task.repeat && (
                      <span className="capitalize">↻ {task.repeat}</span>
                    )}
                    {task.reviewer && task.stage !== "Done" && (
                      <span>
                        Review ·{" "}
                        {
                          space.members.find((m) => m.id === task.reviewer)
                            ?.name
                        }
                      </span>
                    )}
                    {task.visibility && task.visibility !== "project" && (
                      <span>
                        {task.visibility === "private" ? "Private" : "Selected"}
                      </span>
                    )}
                    <span
                      className={
                        "priority p" + priorities.indexOf(task.priority)
                      }
                    >
                      <i />
                      <i />
                      <i />
                      {task.priority}
                    </span>
                    {!!task.checklist.length && (
                      <span>
                        <ListChecks />
                        {task.checklist.filter((c) => c.done).length}/
                        {task.checklist.length}
                      </span>
                    )}
                    {!!task.comments.length && (
                      <span>
                        <MessageSquare />
                        {task.comments.length}
                      </span>
                    )}
                  </div>
                  <div className="row between cardFooter">
                    <span
                      className={
                        "row " +
                        (task.due && task.due < dateKey() && n !== 3
                          ? "danger"
                          : "")
                      }
                    >
                      <CalendarDays />
                      {task.due === dateKey()
                        ? "Today"
                        : task.due
                          ? shortDate(task.due)
                          : "No due date"}
                    </span>
                    <Avatar
                      person={space.members.find((m) => m.id === task.assigned)}
                    />
                  </div>
                </article>
              ))}
              {editable && (
                <button className="addLine" onClick={add}>
                  <Plus />
                  Add task
                </button>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}

export function Records({
  space,
  pid,
  search,
  open,
  kind,
}: Props & { kind: "expense" | "topic" }) {
  const [month, setMonth] = useState("");
  const records = space.items.filter(
    (i) =>
      i.kind === kind &&
      i.title.toLowerCase().includes(search) &&
      (pid
        ? pid === i.project
        : space.projects.some((p) => p.id === i.project && !p.archived)) &&
      (i.kind !== "expense" || i.date.startsWith(month)),
  );
  const bills = records
    .filter((i) => i.kind === "expense")
    .sort((a, b) => b.date.localeCompare(a.date));
  const project = (id: string) => space.projects.find((p) => p.id === id)!;
  function report() {
    const rows = [
      ["Date", "Project", "Category", "Title", "Currency", "Amount"],
      ...bills.map((i) => [
        i.date,
        project(i.project).name,
        i.category,
        i.title,
        i.currency,
        ((i.income ? 1 : -1) * i.amount) / 100,
      ]),
    ];
    const csv = rows
      .map((row) =>
        row
          .map((v) => {
            const value =
              typeof v === "string" && /^\s*[=+@-]/.test(v)
                ? "'" + v
                : String(v);
            return '"' + value.replaceAll('"', '""') + '"';
          })
          .join(","),
      )
      .join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(["\uFEFF", csv], { type: "text/csv" }),
    );
    a.download = "ledger.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return (
    <section className="stack">
      {kind === "expense" && (
        <>
          <div className="row between">
            <input
              aria-label="Filter by month"
              style={{ width: 190 }}
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
            />
            <button className="btn" disabled={!bills.length} onClick={report}>
              <Download />
              Export CSV
            </button>
          </div>
          {Array.from(new Set(bills.map((b) => b.currency))).map((currency) => {
            const sum = (income: boolean) =>
              bills
                .filter((b) => b.currency === currency && b.income === income)
                .reduce((s, b) => s + b.amount, 0);
            return (
              <div className="totals panel" key={currency}>
                {["Expenses", "Income", "Net"].map((name, i) => (
                  <div key={name}>
                    <p>{name}</p>
                    <h2>
                      {money(
                        [sum(false), sum(true), sum(true) - sum(false)][i],
                        currency,
                      )}
                    </h2>
                  </div>
                ))}
              </div>
            );
          })}
        </>
      )}
      {!records.length && (
        <p className="panel">
          {kind === "topic"
            ? "No topics here yet."
            : "No transactions to display. Ledgers are private to admins unless shared in project settings."}
        </p>
      )}
      {(kind === "expense" ? bills : records).map((i) => (
        <button
          key={i.id}
          className="panel row between wrap left"
          onClick={() => open({ kind: i.kind, id: i.id })}
        >
          <div>
            <Tag project={project(i.project)} />
            <h3>{i.title}</h3>
            <p>
              {i.kind === "expense"
                ? i.category + " · " + shortDate(i.date)
                : i.description.slice(0, 110)}
            </p>
          </div>
          {i.kind === "expense" ? (
            <b>
              {i.income ? "+" : "−"} {money(i.amount, i.currency)}
            </b>
          ) : (
            <span className="row">
              <MessageSquare />
              {i.comments.length}
            </span>
          )}
        </button>
      ))}
    </section>
  );
}

export function People({
  space,
  me,
  save,
  edit,
  preview,
}: {
  space: Workspace;
  me: Member;
  save: Save;
  edit: (id: string) => void;
  preview: boolean;
}) {
  const [copied, setCopied] = useState("");
  const pending = space.invites.filter(
    (i) => i.expires > new Date().toISOString(),
  );
  return (
    <section className="stack">
      {space.members.map((m) => (
        <div className="panel row wrap" key={m.id}>
          <Avatar person={m} />
          <div>
            <b>
              {m.name} {m.id === me.id ? "(you)" : ""}
            </b>
            <p>{m.email}</p>
          </div>
          <span className="push capitalize">{m.role}</span>
          <span className="muted">
            {space.projects.filter((p) => belongs(p, m)).length} projects
          </span>
          {manages(me) &&
            m.role !== "owner" &&
            (m.role !== "admin" || me.role === "owner") && (
              <button className="btn" onClick={() => edit(m.id)}>
                <Settings2 />
                Access
              </button>
            )}
        </div>
      ))}
      {!!pending.length && <h2>Pending invitations</h2>}
      {pending.map((i) => {
        const link = location.origin + "/workspace";
        return (
          <div className="panel row wrap" key={i.id}>
            <div>
              <b>{i.email}</b>
              <p>
                {i.role} · Expires {new Date(i.expires).toLocaleDateString()}
              </p>
            </div>
            {!preview && (
              <>
                <button
                  className="btn push"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(link);
                      setCopied(i.id);
                    } catch {
                      window.prompt("Copy sign-in link", link);
                    }
                  }}
                >
                  <Link2 />
                  {copied === i.id ? "Copied" : "Copy link"}
                </button>
                <a
                  className="btn"
                  href={
                    "mailto:" +
                    encodeURIComponent(i.email) +
                    "?subject=" +
                    encodeURIComponent("Join " + space.name) +
                    "&body=" +
                    encodeURIComponent(
                      "Sign in with " +
                        i.email +
                        " and accept your invitation to " +
                        space.name +
                        " at " +
                        link,
                    )
                  }
                >
                  <Mail />
                  Email link
                </a>
              </>
            )}
            <button
              className="btn danger"
              onClick={() => save({ type: "revoke", id: i.id })}
            >
              Revoke
            </button>
          </div>
        );
      })}
    </section>
  );
}
