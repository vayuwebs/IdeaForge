"use client";
import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import type { Workspace } from "@/lib/hub/model";

export type Status = {
  configured: boolean;
  connected?: boolean;
  workspace?: string;
  project?: string;
  email?: string;
  synced?: string;
  problem?: string;
  busy?: boolean;
  url?: string;
};
export async function callSync(
  action: string,
  workspace: string,
  project?: string,
) {
  const res = await fetch("/api/google", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, workspace, project }),
  });
  const result = await res.json();
  if (!res.ok) throw new Error(result.error || "Could not reach Google sync.");
  return result as Status;
}
const messages: Record<string, string> = {
  expired: "The connection expired. Start again here.",
  cancelled: "Google connection cancelled.",
  permissions: "Allow Tasks and Calendar when connecting Google.",
  inuse: "This Google account is already connected to another member.",
  disconnect:
    "Disconnect the previous Google account before changing accounts or workspaces.",
  retry: "Could not finish syncing. Try Sync now or reconnect Google.",
  project: "Reconnect and choose a project you can edit.",
  reconnect: "Google access expired. Reconnect to resume.",
  membership: "Project access changed. Reconnect to continue.",
};
export function GoogleSync({
  space,
  refresh,
}: {
  space: Workspace;
  refresh: () => void;
}) {
  const [status, setStatus] = useState<Status>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const projects = space.projects.filter((p) => !p.archived);
  const [project, setProject] = useState(projects[0]?.id || "");
  async function run(action: string) {
    setBusy(true);
    setError("");
    try {
      const result = await callSync(
        action,
        space.id,
        action === "connect" ? project : undefined,
      );
      if (result.url) {
        location.assign(result.url);
        return;
      }
      setStatus(result);
      if (action === "sync") refresh();
      if (action === "disconnect") setOpen(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    let cancelled = false;
    const url = new URL(location.href);
    const response = url.searchParams.get("google");
    const start = setTimeout(async () => {
      if (response) {
        url.searchParams.delete("google");
        history.replaceState(history.state, "", url);
        if (response === "connected") {
          await run("sync");
          return;
        }
        setError(messages[response] || messages.retry);
      }
      try {
        const result = await callSync("status", space.id);
        if (!cancelled) {
          setStatus(result);
          if (
            result.workspace === space.id &&
            result.project &&
            projects.some((p) => p.id === result.project)
          )
            setProject(result.project);
        }
      } catch (e) {
        if (!cancelled) setError((e as Error).message);
      }
    }, 0);
    return () => {
      cancelled = true;
      clearTimeout(start);
    };
    // Refresh even when only Google changed, with no workspace version bump.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [space]);
  const here = status?.connected && status.workspace === space.id;
  const problem = status?.problem && messages[status.problem];
  if (!status && !error) return null;
  return (
    <div className="panel stack googleSync">
      <div className="row wrap">
        <RefreshCw />
        <div>
          <b>
            {here
              ? "Google Tasks · " + status.email
              : status?.connected
                ? "Connected in another workspace"
                : "Sync with Google Tasks"}
          </b>
          <p>
            {!status?.configured
              ? "Background sync needs the Google web client secret in Vercel."
              : here
                ? busy || status.busy
                  ? "Syncing…"
                  : status.synced
                    ? "Last synced " + new Date(status.synced).toLocaleString()
                    : "Ready for first sync"
                : status.connected
                  ? "Only one workspace can import your personal tasks at a time."
                  : "See personal Google tasks here and send your assignments to Google."}
          </p>
        </div>
        {here && (
          <button
            className="btn push"
            disabled={busy}
            onClick={() => run("sync")}
          >
            Sync now
          </button>
        )}
        {status?.configured && (
          <button
            className={"btn" + (here ? "" : " push")}
            disabled={busy}
            onClick={() => setOpen(!open)}
          >
            {open
              ? "Close"
              : status.connected
                ? "Manage"
                : problem
                  ? "Reconnect"
                  : "Connect Google"}
          </button>
        )}
      </div>
      {(error || problem) && (
        <p className="alert" role="alert">
          {error || problem}
        </p>
      )}
      {open && (
        <fieldset disabled={busy}>
          {(!status?.connected || here) && (
            <>
              <label>
                Project for new private Google tasks
                <select
                  value={project}
                  onChange={(e) => setProject(e.target.value)}
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
              <p>
                Open tasks from all Google lists arrive as private tasks. Your
                open assignments across this workspace go to your default Google
                list. Titles, due dates and completion sync about every five
                minutes. Deleting a copy leaves the other intact. Reassignment
                stops updates to the old copy.
              </p>
              <p>
                Google Calendar will show your primary calendar. Events stay
                personal. IdeaForge stores an encrypted Google credential for
                background sync until you disconnect.
              </p>
              <button
                className="btn primary"
                disabled={!project}
                onClick={() => run("connect")}
              >
                Continue to Google
              </button>
            </>
          )}
          {status?.connected && (
            <button
              className="btn danger"
              onClick={() =>
                confirm(
                  "Stop automatic sync and remove the saved credential? Existing copies will stay in place.",
                ) && run("disconnect")
              }
            >
              Disconnect {status.email}
            </button>
          )}
        </fieldset>
      )}
    </div>
  );
}
