import { test } from "node:test";
import assert from "node:assert/strict";
import { createSpace, change, visible } from "../lib/hub/model.ts";
import { defaults, classify } from "../lib/hub/inbox.ts";

const identity = (name) => ({
  name,
  id: crypto.randomUUID(),
  email: name + "@example.org",
});
const owner = identity("owner"),
  member = identity("member");
function setup(role = "member") {
  let space = createSpace(owner, "Studio");
  for (const name of ["Website", "Portal"]) {
    space = change(space, owner, {
      type: "project",
      name,
      color: "#7256da",
      description: "",
      people: [],
      sharedLedger: false,
      archived: false,
    });
  }
  const project = space.projects[0].id;
  space = change(space, owner, {
    type: "invite",
    email: member.email,
    projects: [project],
    role,
  });
  const accept = { type: "respond", id: space.invites[0].id, accept: true };
  const item = {
    kind: "task",
    project,
    title: "Launch",
    description: "",
    assigned: member.id,
    stage: "To do",
    priority: "Medium",
    due: null,
    checklist: [],
  };
  return { space, accept, item };
}
test("invitations require an explicit matching identity and expire or revoke", () => {
  const { space, accept } = setup();
  assert.throws(() => change(space, owner, accept));
  assert.throws(() =>
    change(
      change(space, owner, { type: "revoke", id: accept.id }),
      member,
      accept,
    ),
  );
  const joined = change(space, member, accept);
  assert.throws(() => change(joined, member, accept));
  space.invites[0].expires = "2020-01-01T00:00:00Z";
  assert.throws(() => change(space, member, accept));
});
test("project members collaborate and removal clears assignments", () => {
  const { space, accept, item } = setup();
  let joined = change(space, member, accept);
  assert.equal(visible(joined, member).projects.length, 1);
  assert.throws(() =>
    change(joined, member, {
      type: "save",
      item: { ...item, project: space.projects[1].id },
    }),
  );
  joined = change(joined, member, { type: "save", item });
  const id = joined.items[0].id;
  joined = change(joined, owner, { type: "comment", id, text: "Looks good" });
  joined = change(joined, member, {
    type: "save",
    id,
    item: { ...item, stage: "Done" },
  });
  assert.equal(joined.items[0].comments.length, 1);
  joined = change(joined, owner, {
    type: "person",
    id: member.id,
    projects: [],
    role: null,
  });
  assert.equal(joined.items[0].assigned, null);
  assert.throws(() => visible(joined, member));
});
test("roles stay in their workspace, viewers cannot write, ledgers start private", () => {
  const { space, accept, item } = setup("viewer");
  const second = createSpace(member, "Agency");
  assert.equal(visible(second, member).members[0].role, "owner");
  let joined = change(space, member, accept);
  assert.throws(() =>
    change(joined, member, { type: "save", item: { ...item, assigned: null } }),
  );
  joined = change(joined, owner, {
    type: "save",
    item: {
      kind: "expense",
      project: item.project,
      title: "Hosting",
      description: "",
      category: "Tools",
      amount: 25000,
      currency: "INR",
      date: "2026-12-01",
      income: false,
    },
  });
  assert.equal(visible(joined, member).items.length, 0);
  assert.throws(() => change(joined, owner, { type: "save", item }));
});
test("owner cannot be removed by an admin and transfers preserve one owner", () => {
  const { space, accept } = setup("admin");
  const joined = change(space, member, accept);
  assert.throws(() =>
    change(joined, member, {
      type: "person",
      id: owner.id,
      role: null,
      projects: [],
    }),
  );
  const moved = change(joined, owner, { type: "transfer", id: member.id });
  assert.deepEqual(
    moved.members.map((m) => m.role),
    ["admin", "owner"],
  );
});
test("inbox applies mute, promotion and priority rules with whole phrases", () => {
  const mail = {
    id: "1",
    subject: "API usage alert",
    from: "Support <ops@example.org>",
    at: 0,
    labels: [],
  };
  assert.equal(classify(mail, defaults).category, "APIs");
  assert.equal(
    classify({ ...mail, subject: "Capital update" }, defaults),
    null,
  );
  const promo = { ...mail, labels: ["CATEGORY_PROMOTIONS", "IMPORTANT"] };
  assert.equal(classify(promo, defaults), null);
  assert.equal(
    classify(promo, { ...defaults, vip: "@example.org" }).category,
    "APIs",
  );
  assert.equal(
    classify(
      { ...mail, labels: ["STARRED"] },
      { ...defaults, mute: "ops@example.org" },
    ),
    null,
  );
  assert.equal(
    classify({ ...mail, subject: "Hello", labels: ["IMPORTANT"] }, defaults)
      .category,
    "Other important",
  );
});
