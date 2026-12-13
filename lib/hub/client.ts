import {
  createSpace,
  change,
  colors,
  priorities,
  stages,
  type Member,
  type Task,
  type Workspace,
} from "./model";

export async function api<T>(query = "", body?: unknown): Promise<T> {
  const response = await fetch(
    "/api/hub" + query,
    body === undefined
      ? { cache: "no-store" }
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
  );
  if (response.status === 401) location.assign("/login");
  const value = await response.json();
  if (!response.ok)
    throw Object.assign(new Error(value.error), { status: response.status });
  return value;
}
export function dateKey(date = new Date()) {
  return new Date(date.valueOf() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
export function shortDate(day: string) {
  return new Date(day + "T12:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: day.slice(0, 4) !== dateKey().slice(0, 4) ? "numeric" : undefined,
  });
}
export function money(amount: number, currency: string) {
  return (
    currency +
    " " +
    (amount / 100).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}
export function sample(): Workspace {
  const members: Member[] = [
    "Janmejay Patel",
    "Riya Shah",
    "Arjun Mehta",
    "Maya Rao",
    "Karan Singh",
  ].map((name, i) => ({
    name,
    email: name.split(" ")[0].toLowerCase() + "@example.com",
    id: crypto.randomUUID(),
    role: i ? "member" : "owner",
  }));
  const me = members[0];
  let space = createSpace(me, "YWeb Studio");
  space.members = members;
  for (const [i, name] of [
    "Website redesign",
    "Client portal",
    "Growth campaigns",
    "Operations",
  ].entries()) {
    space = change(space, me, {
      type: "project",
      name,
      color: colors[i],
      people: members.slice(1).map((m) => m.id),
      sharedLedger: false,
      description: "",
      archived: false,
    });
  }
  const examples: [string, number, number, number, number, number][] = [
    ["Design the new pricing page", 0, 0, 2, 0, -1],
    ["Map the client onboarding flow", 1, 0, 1, 2, 3],
    ["Plan the next email campaign", 2, 0, 0, 0, 5],
    ["Review vendor renewals", 3, 0, 1, 0, 6],
    ["Build the project dashboard", 1, 1, 2, 0, 0],
    ["Write homepage copy", 0, 1, 1, 0, 0],
    ["Set up lead tracking", 2, 1, 2, 4, 4],
    ["Test mobile navigation", 0, 2, 2, 2, -1],
    ["Check the monthly budget", 3, 2, 0, 0, 1],
    ["Approve launch creatives", 2, 2, 1, 1, 3],
    ["Finalize the color palette", 0, 3, 1, 1, -2],
    ["Connect client sign-in", 1, 3, 2, 4, -1],
  ];
  space.items = examples.map(([title, p, s, pri, who, offset], i): Task => {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    return {
      id: crypto.randomUUID(),
      kind: "task",
      project: space.projects[p].id,
      title,
      description: "",
      priority: priorities[pri],
      stage: stages[s],
      author: me.id,
      assigned: i === 3 ? null : members[who].id,
      reviewer: i === 7 ? me.id : null,
      repeat: i === 8 ? "monthly" : null,
      due: dateKey(date),
      updated: new Date().toISOString(),
      checklist:
        i % 3 === 1
          ? ["Agree on scope", "Prepare first version", "Review with team"].map(
              (text, n) => ({ text, done: n < s }),
            )
          : [],
      comments:
        i % 2 === 0
          ? [
              {
                text: "Let’s review this at the team meeting.",
                author: me.id,
                name: me.name,
                at: new Date().toISOString(),
              },
            ]
          : [],
    };
  });
  for (const [i, p] of space.projects.entries()) {
    p.lead = members[i].id;
    p.milestone = [
      "Approve page layouts",
      "Client walkthrough",
      "Campaign launch",
      "Close monthly accounts",
    ][i];
    const end = new Date();
    end.setDate(end.getDate() + 5 + i * 3);
    p.deadline = dateKey(end);
  }
  const dependent = space.items[0];
  if (dependent.kind === "task") dependent.dependsOn = [space.items[5].id];
  space = change(space, me, {
    type: "save",
    item: {
      kind: "topic",
      project: space.projects[0].id,
      title: "Launch plan",
      description: "What should we include in the first release?",
    },
  });
  return change(space, me, {
    type: "save",
    item: {
      kind: "expense",
      project: space.projects[1].id,
      title: "Domain renewal",
      amount: 120000,
      income: false,
      date: dateKey(),
      currency: "INR",
      description: "",
      category: "Software",
    },
  });
}
