import { test } from "node:test";
import assert from "node:assert/strict";
import { change, visible, createSpace } from "../lib/hub/model.ts";
import { reconcile, marker, googleFields } from "../lib/hub/reconcile.ts";
test("completion patches leave personal notes and long Google titles untouched", () => {
  const title = "x".repeat(211);
  const patch = googleFields(
    "id",
    { title: title.slice(0, 200), due: null, done: true },
    { title, status: "needsAction", notes: "personal" },
  );
  assert.deepEqual(patch, { status: "completed" });
});

const person = (role) => ({
  role,
  id: crypto.randomUUID(),
  name: role,
  email: role + "@example.org",
});
const owner = person("owner"),
  a = person("member"),
  b = person("member"),
  reader = person("viewer"),
  outsider = person("member");
const space = createSpace(owner, "Test");
space.members.push(a, b, reader, outsider);
const project = crypto.randomUUID();
space.projects.push({
  id: project,
  name: "Project",
  people: [a.id, b.id, reader.id],
  archived: false,
  sharedLedger: false,
  color: "#112233",
  description: "",
});
const task = {
  kind: "task",
  title: "Build",
  assigned: a.id,
  project,
  due: null,
  stage: "In progress",
  priority: "High",
  description: "Team notes",
  checklist: [],
};
const add = (overrides) =>
  change(space, a, { type: "save", item: { ...task, ...overrides } });
const forbid = async () => assert.fail("Unexpected Google write");
const remote = {
  id: "abc",
  list: "main",
  title: "Build",
  etag: "v1",
  status: "needsAction",
};
test("private hides reads, overwrites, comments, deletes even from managers", () => {
  const s = add({ visibility: "private" });
  assert.equal(visible(s, a).items.length, 1);
  const id = s.items[0].id;
  for (const p of [owner, b, reader, outsider]) {
    assert.equal(visible(s, p).items.length, 0);
    for (const action of [
      { type: "delete", id },
      { type: "save", id, item: task },
      { type: "comment", id, text: "oops" },
    ])
      assert.throws(() => change(s, p, action));
  }
  assert.throws(() => add({ visibility: "private", assigned: b.id }));
});
test("unassigned defaults to project. Selected includes author and named people only", () => {
  const all = add({ assigned: null });
  for (const p of [a, b, reader, owner])
    assert.equal(visible(all, p).items.length, 1);
  assert.equal(visible(all, outsider).items.length, 0);
  const s = add({
    visibility: "selected",
    audience: [b.id, reader.id],
    assigned: b.id,
  });
  assert.equal(visible(s, owner).items.length, 0);
  assert.equal(visible(s, reader).items.length, 1);
  const item = s.items[0],
    id = item.id;
  assert.throws(() => change(s, reader, { type: "comment", id, text: "no" }));
  assert.throws(() =>
    change(s, b, {
      type: "save",
      id,
      item: { ...item, visibility: "project" },
    }),
  );
  assert.throws(() => add({ visibility: "selected", audience: [outsider.id] }));
  assert.throws(() =>
    add({ visibility: "selected", audience: [reader.id], assigned: b.id }),
  );
  const updated = change(s, b, {
    type: "save",
    id,
    item: { ...item, stage: "Done" },
  });
  assert.equal(updated.items[0].stage, "Done");
  const removed = change(updated, owner, {
    type: "person",
    id: b.id,
    role: null,
    projects: [],
  });
  assert.deepEqual(removed.items[0].audience, [reader.id]);
  assert.equal(removed.items[0].assigned, null);
});
test("new Google tasks import once, privately, without leaking notes or history", async () => {
  const input = [
    { ...remote, notes: "Private notes" },
    { ...remote, id: "old", status: "completed" },
  ];
  const { changes, links } = await reconcile(
    space,
    a.id,
    project,
    [],
    input,
    forbid,
  );
  assert.equal(changes.length, 1);
  assert.equal(changes[0].description, "");
  assert.equal(changes[0].assigned, a.id);
  const imported = { ...space, items: changes };
  assert.equal(visible(imported, owner).items.length, 0);
  assert.equal(
    (await reconcile(imported, a.id, project, links, input, forbid)).changes
      .length,
    0,
  );
  assert.equal(
    (await reconcile(space, a.id, project, links, input, forbid)).changes
      .length,
    0,
  );
});
test("only assignee exports. Retry recognizes legacy marker without copying twice", async () => {
  const s = add({});
  const writes = [];
  const result = await reconcile(s, a.id, project, [], [], async (t, body) => {
    writes.push(body);
    return remote;
  });
  assert.deepEqual(writes, [{ title: "Build", due: null, done: false }]);
  assert.equal(result.links.length, 1);
  const retry = await reconcile(
    s,
    a.id,
    project,
    [],
    [{ ...remote, notes: marker(s.items[0].id) }],
    forbid,
  );
  assert.deepEqual(retry.links, result.links);
  assert.equal(
    (await reconcile(s, b.id, project, [], [], forbid)).links.length,
    0,
  );
  assert.equal(
    (await reconcile(add({ assigned: null }), a.id, project, [], [], forbid))
      .links.length,
    0,
  );
});
test("simultaneous edits merge by field and preserve metadata, done reopens", async () => {
  const s = add({});
  const { links } = await reconcile(
    s,
    a.id,
    project,
    [],
    [],
    async () => remote,
  );
  s.items[0].title = "Revised";
  const copy = {
    ...remote,
    title: "Other",
    due: "2027-02-10T00:00:00Z",
    status: "completed",
  };
  const result = await reconcile(
    s,
    a.id,
    project,
    links,
    [copy],
    async (t, body, r) => {
      assert.equal(r.etag, "v1");
      assert.deepEqual(body, {
        title: "Revised",
        due: "2027-02-10",
        done: true,
      });
      return copy;
    },
  );
  assert.equal(result.changes[0].stage, "Done");
  assert.equal(result.changes[0].description, "Team notes");
  const reopened = await reconcile(
    { ...s, items: result.changes },
    a.id,
    project,
    result.links,
    [{ ...remote, title: "Revised" }],
    forbid,
  );
  assert.equal(reopened.changes[0].stage, "To do");
  assert.equal(reopened.changes[0].due, null);
});
test("removed, archived or reassigned copies do not resurrect or push updates", async () => {
  const s = add({});
  const { links } = await reconcile(
    s,
    a.id,
    project,
    [],
    [],
    async () => remote,
  );
  const deleted = await reconcile(
    s,
    a.id,
    project,
    links,
    [{ ...remote, deleted: true }],
    forbid,
  );
  assert.ok(deleted.links[0].detached);
  const other = { ...remote, title: "Changed" };
  for (const state of [
    space,
    { ...s, items: [{ ...s.items[0], assigned: b.id }] },
    { ...s, projects: [{ ...s.projects[0], archived: true }] },
  ])
    assert.equal(
      (await reconcile(state, a.id, project, links, [other], forbid)).changes
        .length,
      0,
    );
});
