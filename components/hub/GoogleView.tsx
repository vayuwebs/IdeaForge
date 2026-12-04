"use client";
import { useEffect, useCallback, useState } from "react";
import Script from "next/script";
import { ChevronLeft, ChevronRight, Plus, RefreshCw } from "lucide-react";
import {
  allPages,
  connect,
  current,
  forget,
  google,
  type Session,
  type Service,
} from "@/lib/hub/google";
import { dateKey, shortDate } from "@/lib/hub/client";
import type { Workspace, Task, Member } from "@/lib/hub/model";
import Inbox from "./Inbox";
import { Modal, text, type Draft, type Save } from "./Editors";

type Props = {
  space: Workspace;
  me: Member;
  pid: string;
  open: (draft: Draft) => void;
  save: Save;
  editable: boolean;
  preview: boolean;
  view: string;
};
type Connected = Props & { session?: Session };
const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
export default function GoogleView(props: Props) {
  const service = props.view as Service;
  const key = props.me.id + service;
  const [session, setSession] = useState(() => current(key));
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const personal = !props.pid;
  function disconnect() {
    forget(key);
    setSession(undefined);
  }
  useEffect(() => {
    if (!session) return;
    const timer = setTimeout(() => {
      forget(key);
      setSession(undefined);
      setError("Reconnect to refresh your Google session.");
    }, session.expires - Date.now());
    return () => clearTimeout(timer);
  }, [session, key]);
  const data = { ...props, session: personal ? session : undefined };
  return (
    <div className="stack">
      {personal && (
        <div className="row panel between wrap">
          <div>
            <b>
              {service === "Priority inbox"
                ? "Gmail"
                : service === "Calendar"
                  ? "Google Calendar"
                  : service}
            </b>
            <p>
              {props.preview
                ? "Sample workspace · Google is disconnected"
                : session
                  ? session.email + " · Private to you"
                  : "Connect your Google account for this session."}
            </p>
          </div>
          {!props.preview &&
            (session ? (
              <button className="btn" onClick={disconnect}>
                Disconnect
              </button>
            ) : !clientId ? (
              <p>
                Set the Google OAuth web client ID to enable this connection.
              </p>
            ) : (
              <>
                <Script
                  src="https://accounts.google.com/gsi/client"
                  onReady={() => setReady(true)}
                  onError={() => setError("Could not load Google sign-in.")}
                />
                <button
                  className="btn primary"
                  disabled={!ready}
                  onClick={async () => {
                    setReady(false);
                    setError("");
                    try {
                      setSession(
                        await connect(service, key, clientId, props.me.email),
                      );
                    } catch (e) {
                      setError((e as Error).message);
                    } finally {
                      setReady(true);
                    }
                  }}
                >
                  Connect Google
                </button>
              </>
            ))}
        </div>
      )}
      {error && <div className="alert">{error}</div>}
      {service === "Calendar" ? (
        <Calendar key={data.session?.email || ""} {...data} />
      ) : service === "Priority inbox" ? (
        <Inbox key={session?.email || ""} {...data} />
      ) : (
        <Tasks key={session?.email || ""} {...data} />
      )}
    </div>
  );
}

type RemoteTask = {
  id: string;
  title: string;
  notes?: string;
  status: string;
  due?: string;
  etag: string;
};
type TaskList = { id: string; title: string };
const marker = (task: Task) => "IdeaForge task " + task.id;
const taskPath = (id: string) =>
  "tasks/v1/lists/" + encodeURIComponent(id) + "/tasks";
function Tasks({ session, space, me, save, open, editable }: Connected) {
  const [list, setList] = useState("");
  const [lists, setLists] = useState<TaskList[]>([]);
  const [remote, setRemote] = useState<RemoteTask[]>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const own = space.items.filter(
    (i): i is Task =>
      i.kind === "task" &&
      i.assigned === me.id &&
      space.projects.some((p) => p.id === i.project && !p.archived),
  );
  useEffect(() => {
    if (!session) return;
    allPages<TaskList>(session, "tasks/v1/users/@me/lists?maxResults=100")
      .then((values) => {
        setLists(values);
        setList(values[0]?.id || "");
      })
      .catch((e) => setError(e.message));
  }, [session]);
  const load = useCallback(
    async (work?: () => Promise<unknown>) => {
      if (!session || !list) return;
      setBusy(true);
      setError("");
      try {
        if (work) await work();
        setRemote(
          await allPages<RemoteTask>(
            session,
            taskPath(list) +
              "?showCompleted=true&showHidden=true&maxResults=100",
          ),
        );
      } catch (e) {
        setRemote(undefined);
        setError((e as Error).message);
      } finally {
        setBusy(false);
      }
    },
    [session, list],
  );
  useEffect(() => {
    const timer = setTimeout(() => load(), 0);
    return () => clearTimeout(timer);
  }, [load]);
  const linked = (t: Task) =>
    remote?.find((r) => r.notes?.split("\n").includes(marker(t)));
  function push(t: Task) {
    const match = linked(t);
    if (
      !session ||
      !confirm(
        "Write the project task title, due date and completion to " +
          session.email +
          " in the selected Google list?",
      )
    )
      return;
    load(async () => {
      const values = {
        title: t.title,
        due: t.due ? t.due + "T00:00:00Z" : null,
        status: t.stage === "Done" ? "completed" : "needsAction",
      };
      if (match)
        await google(
          session,
          taskPath(list) + "/" + encodeURIComponent(match.id),
          "PATCH",
          values,
          match.etag,
        );
      else {
        const latest = await allPages<RemoteTask>(
          session,
          taskPath(list) + "?showCompleted=true&showHidden=true&maxResults=100",
        );
        if (!latest.some((r) => r.notes?.split("\n").includes(marker(t))))
          await google(session, taskPath(list), "POST", {
            ...values,
            notes: marker(t),
          });
      }
    });
  }
  return (
    <fieldset disabled={busy}>
      <p>
        Transfer changes on demand. Project assignments, comments and subtasks
        stay in IdeaForge. Linked copies are matched within the selected Google
        list.
      </p>
      {error && <div className="alert">{error}</div>}
      {session && (
        <div className="row">
          <label>
            Google task list
            <select
              value={list}
              onChange={(e) => {
                setRemote(undefined);
                setList(e.target.value);
              }}
            >
              {lists.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title}
                </option>
              ))}
            </select>
          </label>
          <button className="btn push" onClick={() => load()}>
            <RefreshCw />
            Refresh
          </button>
        </div>
      )}
      <h2>Assigned to you</h2>
      {!own.length && <p>No project tasks assigned.</p>}
      {own.map((t) => {
        const copy = linked(t);
        return (
          <div className="panel row wrap" key={t.id}>
            <button
              className="left"
              onClick={() => open({ kind: "task", id: t.id })}
            >
              <b>{t.title}</b>
              <p>
                {t.stage}
                {copy
                  ? " · Google " +
                    (copy.status === "completed" ? "done" : "open")
                  : ""}
              </p>
            </button>
            {remote && (
              <button className="btn push" onClick={() => push(t)}>
                {copy ? "Update Google" : "Copy to Google"}
              </button>
            )}
            {copy && editable && (
              <button
                className="btn"
                onClick={() =>
                  confirm(
                    "Apply the Google title, date and completion to this shared task?",
                  ) &&
                  save({
                    type: "save",
                    id: t.id,
                    item: {
                      ...t,
                      title: copy.title,
                      due: copy.due?.slice(0, 10) || null,
                      stage:
                        copy.status === "completed"
                          ? "Done"
                          : t.stage === "Done"
                            ? "To do"
                            : t.stage,
                    },
                  })
                }
              >
                Apply to project
              </button>
            )}
          </div>
        );
      })}
      {session && remote && (
        <>
          <h2>Personal Google tasks</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const title = text(new FormData(form), "title");
              if (title)
                load(async () => {
                  await google(session, taskPath(list), "POST", { title });
                  form.reset();
                });
            }}
          >
            <div className="row">
              <input
                name="title"
                required
                aria-label="New Google task"
                placeholder="New personal task"
              />
              <button className="btn">
                <Plus />
                Add
              </button>
            </div>
          </form>
          {remote.map((r) => (
            <div className="panel row wrap" key={r.id}>
              <input
                type="checkbox"
                aria-label={"Complete " + r.title}
                checked={r.status === "completed"}
                onChange={(e) => {
                  const status = e.target.checked ? "completed" : "needsAction";
                  load(() =>
                    google(
                      session,
                      taskPath(list) + "/" + encodeURIComponent(r.id),
                      "PATCH",
                      { status },
                      r.etag,
                    ),
                  );
                }}
              />
              <b>{r.title}</b>
              {r.due && shortDate(r.due.slice(0, 10))}
              {editable && !own.some((t) => linked(t)?.id === r.id) && (
                <button
                  className="btn push"
                  onClick={() =>
                    open({
                      kind: "task",
                      title: r.title.slice(0, 200),
                      due: r.due?.slice(0, 10),
                      stage: r.status === "completed" ? "Done" : "To do",
                    })
                  }
                >
                  Copy to project
                </button>
              )}
            </div>
          ))}
        </>
      )}
    </fieldset>
  );
}

type GoogleEvent = {
  id: string;
  summary: string;
  htmlLink?: string;
  hangoutLink?: string;
  start: { date?: string; dateTime?: string };
  end: { date?: string; dateTime?: string };
};
const eventPath = "calendar/v3/calendars/primary/events";
function Calendar({ space, session, pid, open, editable }: Connected) {
  const [month, setMonth] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  );
  const [selected, setSelected] = useState(dateKey());
  const [events, setEvents] = useState<GoogleEvent[]>([]);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState("");
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const year = month.getFullYear(),
    m = month.getMonth();
  const days = Array.from(
    { length: new Date(year, m + 1, 0).getDate() },
    (_, n) => dateKey(new Date(year, m, n + 1)),
  );
  const tasks = space.items.filter(
    (i): i is Task =>
      i.kind === "task" &&
      !!i.due &&
      (pid
        ? i.project === pid
        : space.projects.some((p) => p.id === i.project && !p.archived)),
  );
  const onDay = (day: string) =>
    events.filter((e) => {
      if (e.start.date) return e.start.date <= day && day < (e.end.date || "");
      const start = new Date(day + "T00:00"),
        end = new Date(start);
      end.setDate(end.getDate() + 1);
      return (
        new Date(e.start.dateTime!) < end && new Date(e.end.dateTime!) > start
      );
    });
  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    const params = new URLSearchParams({
      singleEvents: "true",
      orderBy: "startTime",
      timeMin: month.toISOString(),
      timeMax: new Date(year, m + 1, 1).toISOString(),
    });
    allPages<GoogleEvent>(session, eventPath + "?" + params)
      .then((result) => {
        if (!cancelled) {
          setEvents(result);
          setError("");
        }
      })
      .catch((e) => {
        if (!cancelled) {
          setEvents([]);
          setError(e.message);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [session, month, m, year, revision]);
  async function create(f: FormData) {
    const start = new Date(text(f, "start")),
      end = new Date(text(f, "end"));
    if (end <= start) {
      setError("The end must be after the start.");
      return;
    }
    setBusy(true);
    try {
      await google(session!, eventPath + "?conferenceDataVersion=1", "POST", {
        id: creating,
        summary: text(f, "summary"),
        start: { dateTime: start.toISOString() },
        end: { dateTime: end.toISOString() },
        conferenceData: f.has("meet")
          ? {
              createRequest: {
                requestId: creating,
                conferenceSolutionKey: { type: "hangoutsMeet" },
              },
            }
          : undefined,
      });
      setMonth(new Date(start.getFullYear(), start.getMonth(), 1));
      setSelected(dateKey(start));
      setCreating("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function move(step: number) {
    const date = new Date(year, m + step, 1);
    setMonth(date);
    setSelected(dateKey(date));
  }
  return (
    <div className="stack">
      <div className="row wrap">
        <button
          className="icon"
          aria-label="Previous month"
          onClick={() => move(-1)}
        >
          <ChevronLeft />
        </button>
        <h2>
          {month.toLocaleDateString(undefined, {
            month: "long",
            year: "numeric",
          })}
        </h2>
        <button
          className="icon"
          aria-label="Next month"
          onClick={() => move(1)}
        >
          <ChevronRight />
        </button>
        {session && (
          <button
            className="icon"
            aria-label="Refresh events"
            onClick={() => setRevision(revision + 1)}
          >
            <RefreshCw />
          </button>
        )}
        {editable && (
          <button
            className="btn push"
            onClick={() => open({ kind: "task", due: selected })}
          >
            Add task
          </button>
        )}
        {session && (
          <button
            className="btn primary"
            onClick={() => {
              setError("");
              setCreating(crypto.randomUUID().replaceAll("-", ""));
            }}
          >
            New event
          </button>
        )}
      </div>
      {!creating && error && <p className="alert">{error}</p>}
      <div className="month">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
          <b key={d}>{d}</b>
        ))}
        {days.map((day, i) => {
          const count =
            tasks.filter((t) => t.due === day).length + onDay(day).length;
          return (
            <button
              key={day}
              className={day === selected ? "selected" : ""}
              style={
                i ? {} : { gridColumnStart: ((month.getDay() + 6) % 7) + 1 }
              }
              onClick={() => setSelected(day)}
            >
              {i + 1}
              {count > 0 && <small>{count}</small>}
            </button>
          );
        })}
      </div>
      <h2>{shortDate(selected)}</h2>
      {tasks
        .filter((t) => t.due === selected)
        .map((t) => (
          <button
            className="panel row between"
            key={t.id}
            onClick={() => open({ kind: "task", id: t.id })}
          >
            <b>{t.title}</b>
            {t.stage}
          </button>
        ))}
      {onDay(selected).map((e) => (
        <div className="panel row wrap" key={e.id}>
          <b>{e.summary || "Busy"}</b>
          <p>
            {e.start.dateTime
              ? new Date(e.start.dateTime).toLocaleString()
              : "All day"}
          </p>
          {e.hangoutLink?.startsWith("https://meet.google.com/") && (
            <a
              className="link"
              href={e.hangoutLink}
              target="_blank"
              rel="noreferrer"
            >
              Join Meet
            </a>
          )}
          {e.htmlLink?.startsWith("https://") && (
            <a
              className="link push"
              href={e.htmlLink}
              target="_blank"
              rel="noreferrer"
            >
              Google event ↗
            </a>
          )}
        </div>
      ))}
      {!tasks.some((t) => t.due === selected) && !onDay(selected).length && (
        <p>Nothing scheduled for this date.</p>
      )}
      {creating && (
        <Modal title="New Google event" close={() => setCreating("")}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              create(new FormData(e.currentTarget));
            }}
          >
            {error && <p className="alert">{error}</p>}
            <p>
              Primary calendar ·{" "}
              {Intl.DateTimeFormat().resolvedOptions().timeZone}
            </p>
            <label>
              Title
              <input name="summary" required />
            </label>
            <label>
              Starts
              <input
                name="start"
                type="datetime-local"
                defaultValue={selected + "T09:00"}
                required
              />
            </label>
            <label>
              Ends
              <input
                name="end"
                type="datetime-local"
                defaultValue={selected + "T09:30"}
                required
              />
            </label>
            <label className="row">
              <input type="checkbox" name="meet" />
              Add Google Meet link
            </label>
            <button disabled={busy} className="btn primary">
              Create event
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}
