"use client";
import "@/app/dashboards.css";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Layers3,
  PanelsTopLeft,
  SquareCheckBig,
  CalendarDays,
  Inbox,
  Wallet,
  MessagesSquare,
  Users,
  Search,
  Plus,
  ChevronRight,
  ChevronsUpDown,
  Menu,
  X,
  LogOut,
  Settings2,
  Bell,
  RefreshCw,
  Archive,
  Sun,
  ChartNoAxesCombined,
  ChartBar,
} from "lucide-react";
import {
  belongs,
  manages,
  change,
  type Action,
  type Workspace,
  type Directory,
} from "@/lib/hub/model";
import { sample, api, dateKey } from "@/lib/hub/client";
import { notices } from "@/lib/hub/workflow";
import { Today, Portfolio, Feed } from "./Dashboards";
import { signOut } from "@/app/login/actions";
import {
  Modal,
  ItemEditor,
  ProjectEditor,
  PersonEditor,
  type Draft,
  text,
} from "./Editors";
import { Avatar, Board, Records, People } from "./WorkViews";
import GoogleView from "./GoogleView";
import { GoogleSync } from "./GoogleSync";

const views = {
  Today: Sun,
  Tasks: PanelsTopLeft,
  "My tasks": SquareCheckBig,
  "Project health": ChartNoAxesCombined,
  Workload: ChartBar,
  Topics: MessagesSquare,
  Expenses: Wallet,
  People: Users,
  Calendar: CalendarDays,
  "Priority inbox": Inbox,
  Notifications: Bell,
};
type View = keyof typeof views;
type Editor = {
  name: "Workspace" | "Invitations" | "Project" | "Member" | "Item";
  id?: string;
  draft?: Draft;
};
const previewKey = "ideaforge-sample-1";
export default function Hub({ preview = false }: { preview?: boolean }) {
  const [directory, setDirectory] = useState<Directory>();
  const [space, setSpace] = useState<Workspace>();
  const [view, setView] = useState<View>("Today");
  const [pid, setPid] = useState("");
  const [editor, setEditor] = useState<Editor>();
  const [sidebar, setSidebar] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const sequence = useRef(0);
  const lock = useRef(false);
  const close = () => {
    setEditor(undefined);
    setError("");
  };
  const go = (target: View, project = "") => {
    setPid(project);
    setView(target);
    setSearch("");
    setSidebar(false);
    close();
  };
  const refresh = useCallback(
    async (requested?: string, first = false) => {
      const seq = ++sequence.current;
      try {
        if (preview) {
          const saved = localStorage.getItem(previewKey);
          const demo: Workspace = saved ? JSON.parse(saved) : sample();
          localStorage.setItem(previewKey, JSON.stringify(demo));
          setSpace(demo);
          setDirectory({
            user: demo.members[0],
            workspaces: [demo],
            invitations: [],
          });
          return;
        }
        const d = await api<Directory>();
        const key = "workspace:" + d.user.id;
        const selected = requested || localStorage.getItem(key);
        const id =
          d.workspaces.find((w) => w.id === selected)?.id ||
          d.workspaces[0]?.id;
        const data = id ? await api<Workspace>("?workspace=" + id) : undefined;
        if (seq !== sequence.current) return;
        if (id) localStorage.setItem(key, id);
        setDirectory(d);
        setSpace(data);
        setPid((current) =>
          data?.projects.some((p) => p.id === current) ? current : "",
        );
        if (first && d.invitations.length) setEditor({ name: "Invitations" });
      } catch (failure) {
        if (seq !== sequence.current) return;
        if ((failure as { status?: number }).status === 403)
          setSpace(undefined);
        setError((failure as Error).message);
      }
    },
    [preview],
  );
  useEffect(() => {
    const timer = setTimeout(() => {
      const target = new URLSearchParams(location.search).get("view");
      if (target && Object.hasOwn(views, target)) setView(target as View);
      refresh(undefined, true);
    }, 0);
    return () => clearTimeout(timer);
  }, [refresh]);
  useEffect(() => {
    if (editor || busy || preview || !directory) return;
    const tick = () => {
      if (!document.hidden && !lock.current) refresh(space?.id);
    };
    const timer = setInterval(tick, 60000);
    return () => clearInterval(timer);
  }, [editor, busy, preview, directory, space?.id, refresh]);
  function edit(next: Editor) {
    sequence.current++;
    setError("");
    setSidebar(false);
    setEditor(next);
  }
  async function save(action: Action, stay = false) {
    if (lock.current || !directory) return false;
    lock.current = true;
    sequence.current++;
    setBusy(true);
    setError("");
    try {
      let updated: Workspace | null;
      if (preview) {
        updated = change(space!, directory.user, action);
        localStorage.setItem(previewKey, JSON.stringify(updated));
      } else {
        const invite =
          action.type === "respond"
            ? directory.invitations.find((i) => i.id === action.id)
            : null;
        updated = await api<Workspace | null>("", {
          action,
          workspace:
            action.type === "create"
              ? undefined
              : invite?.workspace || space?.id,
          version: invite?.version || space?.version,
        });
      }
      if (updated) setSpace(updated);
      if (!stay) close();
      if (action.type === "project" && updated)
        go(
          "Tasks",
          action.id || updated.projects[updated.projects.length - 1].id,
        );
      if (action.type === "invite") go("People");
      if (
        action.type === "respond" ||
        action.type === "create" ||
        action.type === "rename"
      ) {
        go("Tasks");
        await refresh(updated?.id || space?.id);
      }
      return true;
    } catch (failure) {
      setError((failure as Error).message);
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function logout() {
    try {
      await signOut();
      location.assign("/login");
    } catch (e) {
      setError((e as Error).message);
    }
  }
  const me = space?.members.find((m) => m.id === directory?.user.id);
  const today = dateKey();
  const notifications = space && me ? notices(space, me.id, today) : [];
  const receiptKey = "if-notices:" + me?.id + ":" + space?.id;
  const [receipt, setReceipt] = useState<{ key: string; ids: string[] }>({
    key: "",
    ids: [],
  });
  useEffect(() => {
    function load() {
      try {
        const ids = JSON.parse(localStorage.getItem(receiptKey) || "[]");
        setReceipt({ key: receiptKey, ids: Array.isArray(ids) ? ids : [] });
      } catch {}
    }
    const timer = setTimeout(load, 0);
    window.addEventListener("storage", load);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("storage", load);
    };
  }, [receiptKey]);
  const read = receipt.key === receiptKey ? receipt.ids : [];
  const unread =
    notifications.filter((n) => !read.includes(n.key)).length +
    (directory?.invitations.length || 0);
  function mark(keys: string[]) {
    const ids = notifications
      .filter((n) => keys.includes(n.key) || read.includes(n.key))
      .map((n) => n.key);
    setReceipt({ key: receiptKey, ids });
    try {
      localStorage.setItem(receiptKey, JSON.stringify(ids));
    } catch {}
  }
  const admin = manages(me);
  const project = space?.projects.find((p) => p.id === pid);
  const projects =
    space?.projects.filter((p) => (pid ? p.id === pid : !p.archived)) || [];
  const editable =
    !!me &&
    me.role !== "viewer" &&
    projects.some(
      (p) => !p.archived && (view !== "Expenses" || admin || p.sharedLedger),
    );
  const people =
    space?.members.filter((m) => !project || belongs(project, m)) || [];
  const open = (draft: Draft) => edit({ name: "Item", draft });
  const title = project?.name || (view === "Tasks" ? "All tasks" : view);
  const board = view === "Tasks" || view === "My tasks";
  const kind = board
    ? "task"
    : view === "Expenses"
      ? "expense"
      : view === "Topics"
        ? "topic"
        : null;
  const nav = Object.keys(views) as View[];
  const props = {
    space: space!,
    me: me!,
    pid,
    save,
    open,
    editable,
    search: search.trim().toLowerCase(),
  };
  const warning = error && (
    <div className="alert" role="alert">
      {error}{" "}
      <button
        className="link"
        onClick={() => {
          close();
          refresh(space?.id);
        }}
      >
        Close & refresh
      </button>
    </div>
  );
  const brand = (
    <div className="brand">
      <Layers3 />
      IdeaForge
    </div>
  );
  if (!directory)
    return (
      <main className="hub auth">
        <div className="authBox">
          {brand}
          {warning || <p>Opening workspace…</p>}
          <Link href="/preview">Explore sample workspace</Link>
          {!preview && <button onClick={logout}>Sign out</button>}
        </div>
      </main>
    );
  return (
    <div className="hub shell">
      {sidebar && (
        <button
          className="scrim"
          aria-label="Close navigation"
          onClick={() => setSidebar(false)}
        />
      )}
      <aside className={sidebar ? "shown" : ""}>
        <div className="row between">
          {brand}
          <button
            className="mobile icon"
            onClick={() => setSidebar(false)}
            aria-label="Close menu"
          >
            <X />
          </button>
        </div>
        <button
          className="workspacePicker row"
          onClick={() => edit({ name: "Workspace" })}
        >
          <i>{space?.name[0] || "+"}</i>
          <span>{space?.name || "New workspace"}</span>
          <ChevronsUpDown className="push" />
        </button>
        <nav>
          {nav.map((v, index) => {
            const Icon = views[v];
            return (
              <div key={v}>
                {(index === 0 || v === "Calendar") && (
                  <div className="navHead">
                    {index ? "Personal" : "Workspace"}
                  </div>
                )}
                <button
                  className={!pid && view === v ? "selected" : ""}
                  onClick={() => go(v)}
                >
                  <Icon />
                  {v === "Tasks" ? "All tasks" : v}
                  {v === "Notifications" && unread > 0 && (
                    <small className="push">{unread}</small>
                  )}
                  {v === "My tasks" && space && (
                    <small className="push">
                      {
                        space.items.filter(
                          (i) =>
                            i.kind === "task" &&
                            (i.assigned === me?.id ||
                              (!i.assigned &&
                                i.visibility === "private" &&
                                i.author === me?.id)) &&
                            i.stage !== "Done" &&
                            space.projects.some(
                              (p) => p.id === i.project && !p.archived,
                            ),
                        ).length
                      }
                    </small>
                  )}
                </button>
              </div>
            );
          })}
          <div className="navHead row between">
            Projects
            {admin && (
              <button
                className="icon"
                aria-label="New project"
                onClick={() => edit({ name: "Project" })}
              >
                <Plus />
              </button>
            )}
          </div>
          {space?.projects.map((p) => (
            <button
              className={pid === p.id ? "selected" : ""}
              key={p.id}
              onClick={() => go("Tasks", p.id)}
            >
              <i className="projectDot" style={{ background: p.color }} />
              {p.name}
              {p.archived && <Archive />}
            </button>
          ))}
        </nav>
        <div className="user row">
          <Avatar person={me} />
          <div>
            <b>{directory.user.name}</b>
            <p className="capitalize">{me?.role || directory.user.email}</p>
          </div>
          {preview ? (
            <Link className="icon push" aria-label="Sign in" href="/login">
              <LogOut />
            </Link>
          ) : (
            <button
              className="icon push"
              aria-label="Sign out"
              onClick={logout}
            >
              <LogOut />
            </button>
          )}
        </div>
      </aside>
      <main>
        <header className="row">
          <button
            className="mobile icon"
            aria-label="Menu"
            onClick={() => setSidebar(true)}
          >
            <Menu />
          </button>
          <span className="desktop">{space?.name || "Workspace"}</span>
          <ChevronRight className="desktop" />
          <b>{title}</b>
          <div className="push" />
          {preview && (
            <Link href="/login" className="link">
              Sample · Sign in
            </Link>
          )}
          {kind && (
            <label className="find">
              <Search />
              <input
                aria-label={"Search " + kind + "s"}
                placeholder={"Search " + kind + "s…"}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
          )}
          <button
            className="icon"
            aria-label="Refresh workspace"
            disabled={busy}
            onClick={() => {
              setError("");
              refresh(space?.id);
            }}
          >
            <RefreshCw />
          </button>
          <button
            className="icon bell"
            aria-label="Notifications and invitations"
            onClick={() =>
              space ? go("Notifications") : edit({ name: "Invitations" })
            }
          >
            <Bell />
            {unread > 0 && <i />}
          </button>
        </header>
        <div className="content">
          {!editor && warning}
          {!space || !me ? (
            <div className="panel stack">
              <h1>Start a workspace</h1>
              <p>
                Create one for your team or accept an invitation with{" "}
                {directory.user.email}.
              </p>
              <div className="row wrap">
                <button
                  className="btn primary"
                  onClick={() => edit({ name: "Workspace" })}
                >
                  Create workspace
                </button>
                <button
                  className="btn"
                  onClick={() => edit({ name: "Invitations" })}
                >
                  Invitations ({directory.invitations.length})
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="heading row between wrap">
                <div>
                  <h1>{title}</h1>
                  <p>
                    {project
                      ? project.archived
                        ? "Archived · Read only"
                        : project.description
                      : view === "Today"
                        ? new Date(today + "T12:00").toLocaleDateString(
                            undefined,
                            {
                              weekday: "long",
                              month: "long",
                              day: "numeric",
                              year: "numeric",
                            },
                          ) +
                          " · " +
                          me.name
                        : view === "Project health"
                          ? "Progress and deadlines across active projects, based on shared tasks."
                          : view === "Workload"
                            ? "Expand a person to see their shared work. Private and selected tasks stay out of team totals."
                            : view === "Notifications"
                              ? "Assignments, reviews, deadlines and discussions. Read status is saved on this device."
                              : board
                                ? view === "Tasks"
                                  ? "Track your team’s work across projects."
                                  : "Work assigned to you across projects."
                                : " "}
                  </p>
                </div>
                <div className="row actions">
                  {board && (
                    <button
                      className="faces row"
                      onClick={() => go("People")}
                      title="View people"
                    >
                      {people.slice(0, 4).map((p) => (
                        <Avatar person={p} key={p.id} />
                      ))}
                      {people.length > 4 && (
                        <span className="avatar">+{people.length - 4}</span>
                      )}
                    </button>
                  )}
                  {project && admin && (
                    <button
                      className="btn"
                      aria-label="Project settings"
                      onClick={() => edit({ name: "Project", id: pid })}
                    >
                      <Settings2 />
                    </button>
                  )}
                  {admin && view === "People" && (
                    <button
                      className="btn primary"
                      onClick={() => edit({ name: "Member" })}
                    >
                      <Plus />
                      Invite member
                    </button>
                  )}
                  {admin && view === "Project health" && (
                    <button
                      className="btn primary"
                      onClick={() => edit({ name: "Project" })}
                    >
                      <Plus /> New project
                    </button>
                  )}
                  {editable && view === "Today" && (
                    <button
                      className="btn primary"
                      onClick={() => open({ kind: "task", due: today })}
                    >
                      <Plus /> New task
                    </button>
                  )}
                  {editable && kind && (
                    <button
                      className="btn primary"
                      onClick={() => open({ kind })}
                    >
                      <Plus />
                      New {kind}
                    </button>
                  )}
                </div>
              </div>
              {project && (
                <div className="tabs row">
                  {(["Tasks", "Topics", "Expenses", "Calendar"] as View[]).map(
                    (v) => (
                      <button
                        key={v}
                        className={view === v ? "selected" : ""}
                        onClick={() => go(v, pid)}
                      >
                        {v}
                      </button>
                    ),
                  )}
                </div>
              )}
              {board && !pid && !preview && me.role !== "viewer" && (
                <GoogleSync
                  key={space.id}
                  space={space}
                  refresh={() => refresh(space.id)}
                />
              )}
              {view === "Today" ? (
                <Today
                  key={space.id}
                  {...props}
                  today={today}
                  go={go}
                  preview={preview}
                  onProject={() => edit({ name: "Project" })}
                />
              ) : view === "Project health" || view === "Workload" ? (
                <Portfolio
                  key={view + space.id}
                  {...props}
                  today={today}
                  go={go}
                  workload={view === "Workload"}
                  editProject={(id) => edit({ name: "Project", id })}
                />
              ) : view === "Notifications" ? (
                <Feed
                  key={space.id}
                  notices={notifications}
                  read={read}
                  mark={mark}
                  open={open}
                  invites={directory.invitations.length}
                  showInvites={() => edit({ name: "Invitations" })}
                />
              ) : kind && !projects.length ? (
                <div className="panel stack">
                  <h2>
                    {admin
                      ? "Create a project to get started"
                      : "No active projects assigned"}
                  </h2>
                  {admin ? (
                    <button
                      className="btn primary"
                      onClick={() => edit({ name: "Project" })}
                    >
                      <Plus />
                      New project
                    </button>
                  ) : (
                    <p>Ask the workspace owner to add you to a project.</p>
                  )}
                </div>
              ) : board ? (
                <Board key={view + pid} {...props} mine={view === "My tasks"} />
              ) : kind && kind !== "task" ? (
                <Records {...props} kind={kind} />
              ) : view === "People" ? (
                <People
                  {...props}
                  edit={(id) => edit({ name: "Member", id })}
                  preview={preview}
                />
              ) : (
                <GoogleView
                  key={view + pid + space.id}
                  {...props}
                  view={view}
                  preview={preview}
                />
              )}
            </>
          )}
        </div>
      </main>
      {editor && (
        <Modal
          close={close}
          title={
            editor.name === "Item"
              ? editor.draft!.id
                ? "Details"
                : "New " + editor.draft!.kind
              : editor.name === "Member"
                ? editor.id
                  ? "Member access"
                  : "Invite member"
                : editor.name === "Project"
                  ? editor.id
                    ? "Project settings"
                    : "New project"
                  : editor.name
          }
        >
          {warning}
          <fieldset disabled={busy}>
            {editor.name === "Item" && space && me && (
              <ItemEditor {...props} draft={editor.draft!} />
            )}
            {editor.name === "Project" && space && (
              <ProjectEditor
                space={space}
                save={save}
                project={space.projects.find((p) => p.id === editor.id)}
              />
            )}
            {editor.name === "Member" && space && me && (
              <PersonEditor
                {...props}
                person={space.members.find((m) => m.id === editor.id)}
              />
            )}
            {editor.name === "Invitations" && (
              <>
                {!directory.invitations.length && (
                  <p>No pending invitations for {directory.user.email}.</p>
                )}
                {directory.invitations.map((i) => (
                  <div key={i.id} className="panel stack">
                    <b>{i.name}</b>
                    <p>
                      {i.role} · Expires{" "}
                      {new Date(i.expires).toLocaleDateString()}
                    </p>
                    <div className="row">
                      <button
                        className="btn primary"
                        onClick={() =>
                          save({ type: "respond", id: i.id, accept: true })
                        }
                      >
                        Accept
                      </button>
                      <button
                        className="btn"
                        onClick={() =>
                          save({ type: "respond", id: i.id, accept: false })
                        }
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </>
            )}
            {editor.name === "Workspace" &&
              (preview ? (
                <>
                  <p>Sample edits are saved in this browser.</p>
                  <Link href="/login" className="btn primary">
                    Sign in for team access
                  </Link>
                  <button
                    className="btn"
                    onClick={() => {
                      if (confirm("Reset sample edits?")) {
                        localStorage.removeItem(previewKey);
                        location.reload();
                      }
                    }}
                  >
                    Reset sample
                  </button>
                </>
              ) : (
                <>
                  {directory.workspaces.map((w) => (
                    <button
                      className="btn"
                      key={w.id}
                      onClick={() => {
                        go("Tasks");
                        setSpace(undefined);
                        refresh(w.id);
                      }}
                    >
                      {w.name}
                    </button>
                  ))}
                  {admin && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        save({
                          type: "rename",
                          name: text(new FormData(e.currentTarget), "name"),
                        });
                      }}
                    >
                      <label>
                        Current workspace
                        <input
                          name="name"
                          required
                          defaultValue={space?.name}
                        />
                      </label>
                      <button className="btn">Rename</button>
                    </form>
                  )}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      save({
                        type: "create",
                        name: text(new FormData(e.currentTarget), "name"),
                      });
                    }}
                  >
                    <label>
                      New workspace name
                      <input name="name" required maxLength={200} />
                    </label>
                    <button className="btn primary">Create workspace</button>
                  </form>
                </>
              ))}
          </fieldset>
        </Modal>
      )}
    </div>
  );
}
