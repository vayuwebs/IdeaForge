import { z } from "zod";
export const rulesSchema = z.object({
  categories: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(40),
        terms: z.string().max(1500),
      }),
    )
    .min(5)
    .max(10)
    .refine(
      (c) => new Set(c.map((x) => x.name.toLowerCase())).size === c.length,
      "Give each category a different name.",
    ),
  vip: z.string().max(3000),
  mute: z.string().max(3000),
});
export type Rules = z.infer<typeof rulesSchema>;
export const defaults: Rules = {
  vip: "",
  mute: "",
  categories: [
    {
      name: "Security",
      terms:
        "security alert, unusual activity, password reset, unauthorized, suspicious sign-in",
    },
    {
      name: "APIs",
      terms: "api, quota, service outage, deprecation, usage limit, webhook",
    },
    {
      name: "Purchases",
      terms:
        "order confirmation, purchase, receipt, shipment, refund, subscription renewal",
    },
    {
      name: "Leads",
      terms:
        "new lead, request a demo, quote request, business inquiry, partnership, proposal",
    },
    { name: "Payments", terms: "invoice, payment, overdue, payout, billing" },
    {
      name: "Team & clients",
      terms: "action required, approval, deadline, meeting, review requested",
    },
    { name: "Other important", terms: "" },
  ],
};
export type Mail = {
  id: string;
  from: string;
  subject: string;
  at: number;
  labels: string[];
};
const tokens = (value: string) =>
  value
    .toLowerCase()
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
function matchesSender(list: string, email: string) {
  return tokens(list).some(
    (term) => term === email || email.endsWith("@" + term.replace(/^@/, "")),
  );
}
export function classify(mail: Mail, rules: Rules) {
  const address = (mail.from.match(/<([^>]+)>/)?.[1] || mail.from)
    .trim()
    .toLowerCase();
  if (matchesSender(rules.mute, address)) return null;
  const starred = mail.labels.includes("STARRED");
  const vip = matchesSender(rules.vip, address);
  if (
    !starred &&
    !vip &&
    mail.labels.some((x) =>
      ["CATEGORY_PROMOTIONS", "CATEGORY_SOCIAL", "CATEGORY_FORUMS"].includes(x),
    )
  )
    return null;
  const subject =
    " " + mail.subject.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ") + " ";
  const match = rules.categories.find((c) =>
    tokens(c.terms).some((t) => {
      const phrase = t.replace(/[^\p{L}\p{N}]+/gu, " ").trim();
      return (
        matchesSender(t, address) ||
        (phrase && subject.includes(" " + phrase + " "))
      );
    }),
  );
  const reason = starred
    ? "Starred"
    : vip
      ? "Priority sender"
      : mail.labels.includes("IMPORTANT")
        ? "Important in Gmail"
        : match
          ? "Rule match"
          : "";
  return reason
    ? {
        ...mail,
        category: (match || rules.categories[rules.categories.length - 1]).name,
        reason,
      }
    : null;
}
