import { test } from "node:test";
import assert from "node:assert/strict";
import { change, createSpace, visible } from "../lib/hub/model.ts";
import {
  nextDue,
  activeTasks,
  teamTasks,
  notices,
  health,
  blocked,
} from "../lib/hub/workflow.ts";
import { reconcile } from "../lib/hub/reconcile.ts";

const member = (name, role = "member") => ({
  name,
  id: crypto.randomUUID(),
  role,
  email: name + "@example.org",
});
const owner = member("owner", "owner"),
  author = member("author"),
  worker = member("worker"),
  review = member("review"),
  viewer = member("viewer", "viewer");
const team = [owner, author, worker, review, viewer];
const today = "2027-01-31";
function fixture() {
  const ws = createSpace(owner, "Test");
  ws.members = team;
  const project = crypto.randomUUID();
  ws.projects = [
    {
      id: project,
      name: "Studio",
      color: "#8844cc",
      people: team.map((u) => u.id),
      description: "",
      archived: false,
      sharedLedger: false,
    },
  ];
  const item = {
    kind: "task",
    project,
    title: "Design",
    description: "notes",
    stage: "To do",
    priority: "Medium",
    due: today,
    assigned: worker.id,
    checklist: [{ text: "check", done: true }],
  };
  const add = (s, more) =>
    change(s, author, { type: "save", item: { ...item, ...more } });
  const save = (s, t, more, user = author) =>
    change(s, user, { type: "save", id: t.id, item: { ...t, ...more } });
  return { ws, add, save };
}
test("month end, leap years and weekly dates remain anchored", () => {
  assert.equal(nextDue(today, "monthly"), "2027-02-28");
  assert.equal(nextDue("2027-02-28", "monthly", today), "2027-03-31");
  assert.equal(nextDue("2028-02-29", "yearly"), "2029-02-28");
  assert.equal(nextDue("2031-02-28", "yearly", "2028-02-29"), "2032-02-29");
  assert.equal(nextDue("2026-12-30", "weekly"), "2027-01-06");
});
test("one fresh occurrence on completion even if reopened, with privacy preserved", () => {
  const { ws, add, save } = fixture();
  assert.throws(() => add(ws, { repeat: "monthly", due: null }));
  let s = add(ws, {
    repeat: "monthly",
    visibility: "selected",
    audience: [worker.id],
  });
  s = change(s, worker, { type: "comment", id: s.items[0].id, text: "ok" });
  s = save(s, s.items[0], { stage: "Done" }, worker);
  const [completed, next] = s.items;
  assert.equal(next.due, "2027-02-28");
  assert.equal(next.checklist[0].done, false);
  assert.deepEqual(next.comments, []);
  assert.equal(visible(s, owner).items.length, 0);
  s = save(s, completed, { stage: "To do" });
  s = save(s, s.items[0], { stage: "Done" });
  assert.equal(s.items.length, 2);
  s = save(s, next, { stage: "Done" });
  assert.equal(s.items.find((i) => i.stage === "To do").due, "2027-03-31");
});
test("prerequisites cannot be hidden, cyclic, deleted or skipped", () => {
  const { ws, add, save } = fixture();
  let s = add(ws, {});
  const first = s.items[0];
  s = add(s, { dependsOn: [first.id] });
  const second = s.items[0];
  assert.ok(blocked(second, s.items));
  for (const stage of ["In progress", "In review", "Done"])
    assert.throws(() => save(s, second, { stage }, worker));
  assert.throws(() => save(s, first, { dependsOn: [second.id] }), /itself/);
  assert.throws(
    () => save(s, first, { visibility: "selected", audience: [worker.id] }),
    /restricting/,
  );
  assert.throws(() => change(s, author, { type: "delete", id: first.id }));
  assert.throws(() =>
    save(s, second, { dependsOn: [], stage: "Done" }, worker),
  );
  s = save(s, first, { stage: "Done" }, worker);
  assert.equal(
    save(s, second, { stage: "In progress" }, worker).items[0].stage,
    "In progress",
  );
});
test("only eligible reviewers can approve, request changes and advance a series", () => {
  const { ws, add, save } = fixture();
  for (const reviewer of [worker.id, viewer.id])
    assert.throws(() => add(ws, { reviewer }));
  assert.throws(() =>
    add(ws, {
      reviewer: review.id,
      visibility: "selected",
      audience: [worker.id],
    }),
  );
  let s = add(ws, { reviewer: review.id, repeat: "weekly" });
  const task = s.items[0];
  const decide = (user, approve, note) =>
    change(s, user, { type: "review", approve, note, id: task.id });
  assert.throws(() => decide(review, true));
  assert.throws(() => save(s, task, { stage: "Done", reviewer: null }, worker));
  s = save(s, task, { stage: "In review" }, worker);
  assert.ok(
    notices(visible(s, review), review.id, today).some(
      (n) => n.label === "Approval requested",
    ),
  );
  for (const u of [owner, author, worker, viewer])
    assert.throws(() => decide(u, true));
  assert.throws(() => decide(review, false));
  s = decide(review, false, "Change the header");
  assert.equal(s.items[0].stage, "In progress");
  assert.match(s.items[0].comments[0].text, /header/);
  s = save(s, s.items[0], { stage: "In review" }, worker);
  s = decide(review, true);
  assert.equal(s.items.length, 2);
  assert.equal(s.items[0].reviewer, review.id);
  assert.equal(s.items.find((i) => i.id === task.id).stage, "Done");
  assert.throws(() => decide(review, true));
});
test("private and selected work stays outside team metrics and unauthorized feeds", () => {
  const { ws, add } = fixture();
  let s = add(ws, { due: "2027-01-30" });
  s = add(s, { visibility: "private", assigned: author.id });
  s = add(s, { visibility: "selected", audience: [worker.id, review.id] });
  const id = s.items[0].id;
  assert.throws(() =>
    change(s, worker, {
      type: "comment",
      id,
      text: "Hi",
      mentions: [owner.id],
    }),
  );
  s = change(s, worker, {
    type: "comment",
    id,
    text: "hi",
    mentions: [review.id],
  });
  assert.equal(activeTasks(visible(s, author)).length, 3);
  assert.equal(teamTasks(visible(s, author)).length, 1);
  assert.equal(notices(visible(s, owner), owner.id, today).length, 0);
  assert.ok(
    notices(visible(s, review), review.id, today).some((n) =>
      n.label.includes("mentioned"),
    ),
  );
  assert.ok(
    notices(visible(s, worker), worker.id, today).some(
      (n) => n.label === "Overdue",
    ),
  );
  assert.equal(health(s.projects[0], teamTasks(s), today).status, "At risk");
  s = change(s, owner, {
    type: "person",
    id: review.id,
    role: "member",
    projects: [],
  });
  assert.equal(notices(visible(s, review), review.id, today).length, 0);
  s.projects[0].archived = true;
  assert.equal(activeTasks(s).length, 0);
  assert.equal(notices(s, worker.id, today).length, 0);
});
test("Google completions respect approvals, blockers and recurrence", async () => {
  const { ws, add } = fixture();
  for (const mode of ["approval", "blocked", "repeat"]) {
    let s = add(ws, { assigned: owner.id });
    s = add(
      s,
      mode === "approval"
        ? { reviewer: review.id }
        : mode === "blocked"
          ? { dependsOn: [s.items[0].id] }
          : { repeat: "monthly" },
    );
    const task = s.items[0],
      base = { title: task.title, due: today, done: false };
    const remote = {
      id: "google",
      list: "main",
      title: task.title,
      due: today,
      status: "completed",
    };
    const writes = [];
    const r = await reconcile(
      visible(s, worker),
      worker.id,
      task.project,
      [{ local: task.id, list: "main", remote: "google", base }],
      [remote],
      async (_, fields) => {
        writes.push(fields);
        return remote;
      },
    );
    if (mode === "repeat") {
      assert.equal(r.changes.length, 2);
      assert.equal(r.changes[1].due, "2027-02-28");
      assert.equal(writes.length, 0);
    } else {
      assert.equal(writes[0].done, false);
      assert.equal(r.links[0].base.done, false);
      if (mode === "approval") assert.equal(r.changes[0].stage, "In review");
      else assert.equal(r.changes.length, 0);
    }
  }
});
