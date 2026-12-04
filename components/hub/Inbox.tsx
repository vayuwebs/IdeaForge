"use client";
import { useCallback, useEffect, useState } from "react";
import { Plus, Settings2, RefreshCw, X } from "lucide-react";
import {
  type Mail,
  type Rules,
  defaults,
  rulesSchema,
  classify,
} from "@/lib/hub/inbox";
import { api } from "@/lib/hub/client";
import { google, type Session } from "@/lib/hub/google";
import { Modal, type Draft } from "./Editors";

const path = "gmail/v1/users/me/messages";
type Part = {
  mimeType: string;
  filename?: string;
  parts?: Part[];
  body: { data?: string };
};
function plain(part: Part): string {
  if (part.filename) return "";
  if (part.mimeType === "text/plain" && part.body.data) {
    const bytes = atob(part.body.data.replace(/-/g, "+").replace(/_/g, "/"));
    return new TextDecoder().decode(
      Uint8Array.from(bytes, (c) => c.charCodeAt(0)),
    );
  }
  return part.parts?.map(plain).filter(Boolean).join("\n") || "";
}
async function scan(session: Session, cursor: string) {
  const page = await google<{
    messages?: { id: string }[];
    nextPageToken?: string;
  }>(
    session,
    path +
      "?labelIds=INBOX&maxResults=40" +
      (cursor ? "&pageToken=" + encodeURIComponent(cursor) : ""),
  );
  const ids = page.messages || [],
    rows: Mail[] = [];
  for (let start = 0; start < ids.length; start += 4) {
    rows.push(
      ...(await Promise.all(
        ids.slice(start, start + 4).map(async ({ id }) => {
          const data = await google<{
            internalDate: string;
            labelIds: string[];
            payload: { headers: { name: string; value: string }[] };
          }>(
            session,
            path +
              "/" +
              id +
              "?format=metadata&metadataHeaders=Subject&metadataHeaders=From",
          );
          const header = (name: string) =>
            data.payload.headers.find((h) => h.name.toLowerCase() === name)
              ?.value || "";
          return {
            id,
            labels: data.labelIds,
            at: Number(data.internalDate),
            subject: header("subject") || "(No subject)",
            from: header("from"),
          };
        }),
      )),
    );
  }
  return { rows, next: page.nextPageToken || "" };
}
function RuleEditor({
  initial,
  save,
}: {
  initial: Rules;
  save: (rules: Rules) => Promise<void>;
}) {
  const [draft, set] = useState(initial);
  const [error, setError] = useState("");
  function category(i: number, field: "name" | "terms", value: string) {
    set({
      ...draft,
      categories: draft.categories.map((c, n) =>
        n === i ? { ...c, [field]: value } : c,
      ),
    });
  }
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const result = rulesSchema.safeParse(draft);
        if (!result.success) {
          setError(result.error.issues[0].message);
          return;
        }
        try {
          await save(result.data);
        } catch (e) {
          setError((e as Error).message);
        }
      }}
    >
      <p>
        Use comma-separated subject phrases, sender addresses or domains. The
        first matching category wins. The last catches other important or
        starred mail.
      </p>
      <label>
        Always include senders
        <textarea
          value={draft.vip}
          onChange={(e) => set({ ...draft, vip: e.target.value })}
        />
      </label>
      <label>
        Always hide senders
        <textarea
          value={draft.mute}
          onChange={(e) => set({ ...draft, mute: e.target.value })}
        />
      </label>
      {draft.categories.map((c, i) => (
        <div className="panel stack" key={i}>
          <div className="row">
            <input
              required
              aria-label="Category name"
              value={c.name}
              onChange={(e) => category(i, "name", e.target.value)}
            />
            {draft.categories.length > 5 && (
              <button
                type="button"
                aria-label="Remove category"
                onClick={() =>
                  set({
                    ...draft,
                    categories: draft.categories.filter((_, n) => n !== i),
                  })
                }
              >
                <X />
              </button>
            )}
          </div>
          <textarea
            aria-label="Category rules"
            value={c.terms}
            onChange={(e) => category(i, "terms", e.target.value)}
          />
        </div>
      ))}
      {draft.categories.length < 10 && (
        <button
          type="button"
          className="btn"
          onClick={() =>
            set({
              ...draft,
              categories: [
                ...draft.categories.slice(0, -1),
                { name: "", terms: "" },
                draft.categories.at(-1)!,
              ],
            })
          }
        >
          <Plus />
          Category
        </button>
      )}
      {error && <p role="alert">{error}</p>}
      <button className="btn primary">Save rules</button>
    </form>
  );
}
const samples = [
  "API quota warning",
  "Order confirmation",
  "New lead from website",
  "Weekly newsletter",
  "Review requested",
].map((subject, n) => ({
  subject,
  from: "Sample sender <team@example.com>",
  labels: [],
  at: Date.now(),
  id: String(n),
}));
export default function Inbox({
  session,
  preview,
  open,
  editable,
}: {
  session?: Session;
  preview: boolean;
  open: (d: Draft) => void;
  editable: boolean;
}) {
  const [rules, setRules] = useState<Rules>();
  const [editing, setEditing] = useState(false);
  const [messages, setMessages] = useState<Mail[]>(preview ? samples : []);
  const [active, setActive] = useState("");
  const [reading, setReading] = useState<{ mail: Mail; body: string }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [next, setNext] = useState("");
  const load = useCallback(
    async (cursor = "") => {
      if (!session) return;
      setBusy(true);
      setError("");
      try {
        const page = await scan(session, cursor);
        setNext(page.next);
        setMessages((old) =>
          cursor
            ? Array.from(
                new Map([...old, ...page.rows].map((m) => [m.id, m])).values(),
              )
            : page.rows,
        );
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setBusy(false);
      }
    },
    [session],
  );
  useEffect(() => {
    const timer = setTimeout(() => {
      if (preview)
        setRules(
          JSON.parse(localStorage.getItem("sample-rules") || "null") ||
            defaults,
        );
      else
        api<Rules | null>("?rules")
          .then((r) => setRules(r || defaults))
          .catch((e) => setError(e.message));
      load();
    }, 0);
    return () => clearTimeout(timer);
  }, [preview, load]);
  async function read(mail: Mail) {
    setBusy(true);
    try {
      const result = session
        ? await google<{ snippet: string; payload: Part }>(
            session,
            path + "/" + mail.id + "?format=full",
          )
        : null;
      setReading({
        mail,
        body: result
          ? plain(result.payload) || result.snippet
          : "Sample message",
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const important = rules
    ? messages.map((m) => classify(m, rules)).filter((m) => m !== null)
    : [];
  return (
    <div className="stack">
      {error && <div className="alert">{error}</div>}
      <div className="row wrap">
        <p>
          {busy
            ? "Loading mail…"
            : important.length + " important · " + messages.length + " scanned"}
        </p>
        {session && (
          <button
            className="icon"
            aria-label="Refresh inbox"
            disabled={busy}
            onClick={() => load()}
          >
            <RefreshCw />
          </button>
        )}
        <button
          className="btn push"
          disabled={!rules}
          onClick={() => setEditing(true)}
        >
          <Settings2 />
          Inbox rules
        </button>
      </div>
      <p>
        Starred, important, and rule matches only. Promotions, social and forum
        mail stay hidden unless starred or from a priority sender. Muted senders
        always stay hidden.
      </p>
      <div className="tabs row">
        {["", ...(rules?.categories.map((c) => c.name) || [])].map((name) => (
          <button
            className={active === name ? "selected" : ""}
            key={name}
            onClick={() => setActive(name)}
          >
            {name || "All important"}
          </button>
        ))}
      </div>
      {important
        .filter((m) => !active || m.category === active)
        .map((m) => (
          <button
            className="panel row between wrap left"
            disabled={busy}
            key={m.id}
            onClick={() => read(m)}
          >
            <div>
              <p>{m.from}</p>
              <h3>{m.subject}</h3>
              <small>
                {m.reason} · {new Date(m.at).toLocaleDateString()}
              </small>
            </div>
            <b className="link">{m.category}</b>
          </button>
        ))}
      {next && (
        <button className="btn" disabled={busy} onClick={() => load(next)}>
          Scan older messages
        </button>
      )}
      {editing && rules && (
        <Modal title="Priority inbox rules" close={() => setEditing(false)}>
          <RuleEditor
            initial={rules}
            save={async (value) => {
              if (preview)
                localStorage.setItem("sample-rules", JSON.stringify(value));
              else await api("?rules", value);
              setRules(value);
              setActive("");
              setEditing(false);
            }}
          />
        </Modal>
      )}
      {reading && (
        <Modal title={reading.mail.subject} close={() => setReading(undefined)}>
          <div className="stack">
            <b>{reading.mail.from}</b>
            <div className="messageText">{reading.body}</div>
            {session && (
              <a
                className="link"
                target="_blank"
                rel="noreferrer"
                href={
                  "https://mail.google.com/mail/?authuser=" +
                  encodeURIComponent(session.email) +
                  "#all/" +
                  reading.mail.id
                }
              >
                Open full email or reply in Gmail ↗
              </a>
            )}
            {editable && (
              <button
                className="btn"
                onClick={() => {
                  open({
                    kind: "task",
                    title: reading.mail.subject.slice(0, 200),
                  });
                  setReading(undefined);
                }}
              >
                Use subject in project task
              </button>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
