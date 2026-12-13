"use client";
import { useEffect, useState } from "react";
import {
  AlarmClock,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCheck,
  ChevronRight,
  Circle,
  CircleAlert,
  ClipboardCheck,
  Clock3,
  Inbox,
  MessageSquare,
  UserPlus,
  Users,
  Layers3,
  Repeat2,
  Video,
} from "lucide-react";
import {
  type Task,
  type Workspace,
  type Member,
  manages,
  canAssign,
} from "@/lib/hub/model";
import {
  activeTasks,
  blocked,
  health,
  mine,
  teamTasks,
  type Notice,
} from "@/lib/hub/workflow";
import { dateKey, shortDate } from "@/lib/hub/client";
import { current, allPages } from "@/lib/hub/google";
import { calendarRequest, type GoogleEvent } from "./GoogleView";
import { callSync } from "./GoogleSync";
import { Avatar } from "./WorkViews";
import type { Draft, Save } from "./Editors";

type Props = {
  space: Workspace;
  me: Member;
  open: (d: Draft) => void;
  save: Save;
  editable: boolean;
  today: string;
};
type Nav = (
  view: "Tasks" | "My tasks" | "Calendar" | "Project health" | "Notifications",
  project?: string,
) => void;

function Agenda({
  me,
  space,
  preview,
  today,
  go,
}: Pick<Props, "me" | "space" | "today"> & { preview: boolean; go: Nav }) {
  const [events, setEvents] = useState<GoogleEvent[]>([]);
  const [message, setMessage] = useState("Checking calendar…");
  useEffect(() => {
    let live = true;
    async function load() {
      if (document.hidden) return;
      try {
        const start = new Date(today + "T00:00"),
          end = new Date(start);
        end.setDate(end.getDate() + 1);
        const from = start.toISOString(),
          to = end.toISOString();
        const session = current(me.id + "Calendar");
        const linked =
          !preview && (await callSync("status", space.id)).connected;
        const params = new URLSearchParams({
          timeMin: from,
          timeMax: to,
          singleEvents: "true",
          orderBy: "startTime",
        });
        const values = preview
          ? [
              {
                id: "sample",
                summary: "Weekly project review",
                start: { dateTime: today + "T11:00" },
                end: { dateTime: today + "T11:30" },
              },
            ]
          : linked
            ? await calendarRequest<GoogleEvent[]>({ action: "list", from, to })
            : session
              ? await allPages<GoogleEvent>(
                  session,
                  "calendar/v3/calendars/primary/events?" + params,
                )
              : null;
        if (live) {
          setEvents(values || []);
          setMessage(
            values
              ? "No meetings scheduled today."
              : "Connect Google in Calendar to see your meetings.",
          );
        }
      } catch {
        if (live) {
          setEvents([]);
          setMessage("Open Calendar to check your connection.");
        }
      }
    }
    void load();
    const timer = setInterval(load, 60000);
    window.addEventListener("focus", load);
    return () => {
      live = false;
      clearInterval(timer);
      window.removeEventListener("focus", load);
    };
  }, [me.id, space.id, today, preview]);
  const time = (value: string) =>
    new Date(value).toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit",
    });
  return (
    <section className="dailyBox">
      <div className="dailyHead row between">
        <h2>Schedule</h2>
        <button className="link row" onClick={() => go("Calendar")}>
          Calendar <ArrowRight />
        </button>
      </div>
      <div className="agendaDate row">
        <div>
          <b>{new Date(today + "T12:00").getDate()}</b>
        </div>
        <div>
          <b>
            {new Date(today + "T12:00").toLocaleDateString(undefined, {
              weekday: "long",
            })}
          </b>
          <p>{preview ? "Sample calendar" : "Personal calendar"}</p>
        </div>
      </div>
      {events.map((e) => (
        <div className="meeting" key={e.id}>
          <small>
            {e.start.dateTime
              ? time(e.start.dateTime) +
                (e.end.dateTime ? " – " + time(e.end.dateTime) : "")
              : "All day"}
          </small>
          <b>{e.summary || "Busy"}</b>
          {e.hangoutLink?.startsWith("https://meet.google.com/") && (
            <a
              className="link row"
              href={e.hangoutLink}
              target="_blank"
              rel="noreferrer"
            >
              <Video />
              Join Meet
            </a>
          )}
        </div>
      ))}
      {!events.length && <p className="dailyEmpty">{message}</p>}
    </section>
  );
}

function TaskRow({
  task,
  space,
  today,
  open,
  me,
  save,
  editable,
  claim = false,
}: Props & { task: Task; claim?: boolean }) {
  const waiting = blocked(task, space.items),
    project = space.projects.find((p) => p.id === task.project)!;
  const review = task.reviewer && task.stage === "In review";
  const inspect = () => open({ id: task.id, kind: "task" });
  const act = (changes: Partial<Task>) =>
    save({ type: "save", id: task.id, item: { ...task, ...changes } });
  return (
    <div className="dailyTask row">
      <button
        className="dailyCheck"
        disabled={!editable || waiting}
        title={
          waiting
            ? "Blocked by another task"
            : review
              ? "Open review"
              : task.reviewer
                ? "Submit for review"
                : "Complete task"
        }
        aria-label={
          (review
            ? "Review "
            : task.reviewer
              ? "Submit for review "
              : "Complete ") + task.title
        }
        onClick={() =>
          review
            ? inspect()
            : act({ stage: task.reviewer ? "In review" : "Done" })
        }
      >
        {review ? <ClipboardCheck /> : waiting ? <CircleAlert /> : <Circle />}
      </button>
      <button className="left dailyGrow" onClick={inspect}>
        <b>{task.title}</b>
        <div className="miniMeta row wrap">
          <i style={{ background: project.color }} />
          {project.name}
          {task.repeat && <Repeat2 />}
          {task.visibility === "private" && <span>Private</span>}
          <span className={waiting ? "danger" : ""}>
            {waiting ? "Blocked" : task.stage}
          </span>
        </div>
      </button>
      {claim && canAssign(project, me) && task.reviewer !== me.id ? (
        <button
          className="btn compact"
          onClick={() => act({ assigned: me.id })}
        >
          Claim
        </button>
      ) : (
        <button
          className={"dueTag " + (task.due && task.due < today ? "late" : "")}
          onClick={inspect}
        >
          {task.due === today
            ? "Today"
            : task.due
              ? shortDate(task.due)
              : "No date"}
        </button>
      )}
    </div>
  );
}
export function Today(
  props: Props & { go: Nav; preview: boolean; onProject: () => void },
) {
  const { space, me, today, go, preview } = props;
  const [filter, setFilter] = useState("My work");
  const active = activeTasks(space)
    .filter((t) => t.stage !== "Done")
    .sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999"));
  const own = active.filter((t) => mine(t, me.id));
  const queues = [
    {
      label: "Overdue",
      icon: AlarmClock,
      tone: "coral",
      items: own.filter((t) => t.due && t.due < today),
    },
    {
      label: "Due today",
      icon: CalendarDays,
      tone: "violet",
      items: own.filter((t) => t.due === today),
    },
    {
      label: "For review",
      icon: ClipboardCheck,
      tone: "green",
      items: active.filter(
        (t) => t.stage === "In review" && t.reviewer === me.id,
      ),
    },
    {
      label: "Unassigned",
      icon: Users,
      tone: "blue",
      items: active.filter((t) => !t.assigned && t.visibility !== "private"),
    },
  ];
  const current = queues.find((q) => q.label === filter);
  const tasks = current?.items || own;
  const shared = teamTasks(space);
  const projects = space.projects
    .filter((p) => !p.archived)
    .map((p) => ({ p, ...health(p, shared, today) }))
    .sort(
      (a, b) =>
        b.overdue.length - a.overdue.length ||
        b.waiting.length - a.waiting.length,
    );
  return (
    <div className="daily">
      <div className="dailyStats">
        {queues.map(({ label, icon: Icon, tone, items }) => (
          <button
            key={label}
            className={"statTile " + tone}
            aria-pressed={filter === label}
            onClick={() => setFilter(filter === label ? "My work" : label)}
          >
            <span className="tileIcon">
              <Icon />
            </span>
            <div>
              <span>{label}</span>
              <b>{items.length}</b>
            </div>
            <ChevronRight className="statArrow" />
          </button>
        ))}
      </div>
      <div className="dailyGrid">
        <div className="dailyColumn">
          <section className="dailyBox">
            <div className="dailyHead row between wrap">
              <h2>
                {filter} <small>{tasks.length}</small>
              </h2>
              {current ? (
                <button className="link" onClick={() => setFilter("My work")}>
                  Show my work
                </button>
              ) : (
                <button className="link row" onClick={() => go("My tasks")}>
                  My tasks <ArrowRight />
                </button>
              )}
            </div>
            {!tasks.length && (
              <div className="dailyEmpty center">
                <CheckCheck />
                <h3>
                  {current ? "Nothing in this queue" : "You’re all caught up"}
                </h3>
                <p>
                  {projects.length
                    ? "Check unassigned work or open the team board."
                    : "Create a project or ask an admin for access."}
                </p>
                {projects.length ? (
                  <button className="btn" onClick={() => go("Tasks")}>
                    All tasks
                  </button>
                ) : (
                  manages(me) && (
                    <button className="btn" onClick={props.onProject}>
                      Create project
                    </button>
                  )
                )}
              </div>
            )}
            {tasks.map((task) => (
              <TaskRow
                key={task.id}
                {...props}
                task={task}
                claim={filter === "Unassigned"}
              />
            ))}
          </section>
        </div>
        <div className="dailyColumn">
          <Agenda
            me={me}
            today={today}
            space={space}
            preview={preview}
            go={go}
          />
          <section className="dailyBox">
            <div className="dailyHead row between">
              <h2>Project pulse</h2>
              <button className="link row" onClick={() => go("Project health")}>
                View all <ArrowRight />
              </button>
            </div>
            {projects
              .slice(0, 4)
              .map(({ p, progress, tasks, overdue, waiting }) => (
                <button
                  className="pulseLine left"
                  key={p.id}
                  onClick={() => go("Tasks", p.id)}
                >
                  <div className="row between">
                    <b>{p.name}</b>
                    <span>{tasks.length ? progress + "%" : "—"}</span>
                  </div>
                  <div className="dailyTrack">
                    <i style={{ width: progress + "%", background: p.color }} />
                  </div>
                  <small>
                    {overdue.length
                      ? overdue.length + " overdue"
                      : waiting.length
                        ? waiting.length + " blocked"
                        : tasks.length
                          ? tasks.length + " shared tasks"
                          : "No shared tasks"}
                  </small>
                </button>
              ))}
            {!projects.length && (
              <p className="dailyEmpty">No active projects.</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

export function Portfolio(
  props: Props & {
    go: Nav;
    workload: boolean;
    editProject: (id: string) => void;
  },
) {
  const { space, today, go, me } = props;
  const [pid, setPid] = useState("");
  const projects = space.projects.filter((p) => !p.archived);
  const shared = teamTasks(space);
  if (props.workload) {
    const selected = projects.find((p) => p.id === pid);
    const open = shared.filter(
      (t) => t.stage !== "Done" && (!selected || t.project === selected.id),
    );
    const rows = [
      ...space.members.filter(
        (m) => m.role !== "viewer" && (!selected || canAssign(selected, m)),
      ),
      null,
    ]
      .map((person) => {
        const tasks = open.filter((t) => t.assigned === (person?.id ?? null));
        return {
          person,
          tasks,
          late: tasks.filter((t) => t.due && t.due < today).length,
          waiting: tasks.filter((t) => blocked(t, shared)).length,
        };
      })
      .sort((a, b) => b.tasks.length - a.tasks.length);
    const max = Math.max(1, ...rows.map((r) => r.tasks.length));
    return (
      <div className="dailyColumn">
        <div className="row between wrap">
          <h2>{open.length} open shared tasks</h2>
          <select
            className="dailySelect"
            aria-label="Filter workload by project"
            value={selected?.id || ""}
            onChange={(e) => setPid(e.target.value)}
          >
            <option value="">All active projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <section className="dailyBox">
          {rows.map(({ person, tasks, late, waiting }) => (
            <details className="workloadRow" key={person?.id || "unassigned"}>
              <summary>
                <div className="row">
                  <Avatar person={person || undefined} />
                  <b>{person?.name || "Unassigned"}</b>
                </div>
                <div className="dailyTrack">
                  <i style={{ width: (tasks.length / max) * 100 + "%" }} />
                </div>
                <span>{tasks.length} open</span>
                <span className={late ? "danger" : ""}>{late} overdue</span>
                <span>{waiting} blocked</span>
                <ChevronRight />
              </summary>
              {tasks.map((task) => (
                <TaskRow key={task.id} task={task} {...props} claim={!person} />
              ))}
              {!tasks.length && (
                <p className="dailyEmpty">No open assignments here.</p>
              )}
            </details>
          ))}
        </section>
        <p>
          Bars compare open task counts. They don’t estimate hours or
          availability.
        </p>
      </div>
    );
  }
  return (
    <div className="portfolioGrid">
      {projects.map((p) => {
        const { tasks, status, completed, overdue, waiting, progress } = health(
          p,
          shared,
          today,
        );
        const lead = space.members.find((m) => m.id === p.lead);
        return (
          <section className="dailyBox projectHealth" key={p.id}>
            <div className="row between">
              <span className="healthPill" data-health={status}>
                {status}
              </span>
              {manages(me) && (
                <button
                  className="link"
                  onClick={() => props.editProject(p.id)}
                >
                  Edit project
                </button>
              )}
            </div>
            <button className="left row" onClick={() => go("Tasks", p.id)}>
              <Layers3 style={{ color: p.color }} />
              <h2>{p.name}</h2>
              <ArrowRight className="push" />
            </button>
            <p>{p.milestone || "No milestone set"}</p>
            <div>
              <div className="row between">
                <span>
                  {completed} of {tasks.length} done
                </span>
                <b>{tasks.length ? progress + "%" : "—"}</b>
              </div>
              <div className="dailyTrack">
                <i style={{ background: p.color, width: progress + "%" }} />
              </div>
            </div>
            <div className="row between wrap">
              <span className={overdue.length ? "danger" : ""}>
                {overdue.length} overdue
              </span>
              <span>{waiting.length} blocked</span>
              <span>
                {tasks.filter((t) => t.stage === "In review").length} in review
              </span>
            </div>
            <div className="row between wrap leadLine">
              <span className="row">
                <Avatar person={lead} />
                {lead?.name || "No lead"}
              </span>
              <span className="row">
                <CalendarDays />
                {p.deadline ? shortDate(p.deadline) : "No deadline"}
              </span>
            </div>
            {(!!overdue.length || !!waiting.length) && (
              <details>
                <summary className="link">Tasks needing attention</summary>
                {Array.from(new Set([...overdue, ...waiting])).map((task) => (
                  <TaskRow key={task.id} {...props} task={task} />
                ))}
              </details>
            )}
          </section>
        );
      })}
      {!projects.length && <p>No active projects yet.</p>}
    </div>
  );
}

export function Feed({
  notices,
  read,
  mark,
  open,
  invites,
  showInvites,
}: {
  notices: Notice[];
  read: string[];
  mark: (keys: string[]) => void;
  open: Props["open"];
  invites: number;
  showInvites: () => void;
}) {
  const [unread, setUnread] = useState(false);
  const shown = notices.filter((n) => !unread || !read.includes(n.key));
  return (
    <section className="dailyBox feed">
      <div className="dailyHead row between wrap">
        <div className="segmented row">
          {["All", "Unread"].map((label, i) => (
            <button
              key={label}
              className={unread === !!i ? "active" : ""}
              onClick={() => setUnread(!!i)}
            >
              {label}
            </button>
          ))}
        </div>
        <button
          className="link row"
          onClick={() => mark(notices.map((n) => n.key))}
        >
          <CheckCheck />
          Mark all read
        </button>
      </div>
      <button className="feedRow row" onClick={showInvites}>
        <UserPlus />
        <span className="dailyGrow">Workspace invitations ({invites})</span>
        <ChevronRight />
      </button>
      {shown.map((n) => (
        <div
          key={n.key}
          className={"feedRow row " + (!read.includes(n.key) ? "fresh" : "")}
        >
          {n.detail && n.key.includes("/comment/") ? (
            <MessageSquare />
          ) : n.key.includes("/due/") ? (
            <Clock3 />
          ) : (
            <Inbox />
          )}
          <button
            className="left dailyGrow"
            onClick={() => {
              mark([n.key]);
              open({ kind: n.item.kind, id: n.item.id });
            }}
          >
            <div className="row between wrap">
              <b>{n.label}</b>
              <small>{new Date(n.at).toLocaleDateString()}</small>
            </div>
            <p>
              {n.item.title}
              {n.detail ? " · " + n.detail : ""}
            </p>
          </button>
          {!read.includes(n.key) && (
            <button
              className="icon"
              title="Mark as read"
              aria-label="Mark as read"
              onClick={() => mark([n.key])}
            >
              <Check />
            </button>
          )}
        </div>
      ))}
      {!shown.length && (
        <div className="dailyEmpty center">
          <CheckCheck />
          <h3>No {unread ? "unread " : ""}notifications</h3>
        </div>
      )}
    </section>
  );
}
