export const TOPICS = ["billing", "technical", "account", "other"] as const;
export const PRIORITIES = ["low", "normal", "high", "urgent"] as const;
export const STATUSES = ["new", "open", "pending", "escalated", "solved", "closed"] as const;

export type Topic = (typeof TOPICS)[number];
export type Priority = (typeof PRIORITIES)[number];
export type Status = (typeof STATUSES)[number];

export const TOPIC_LABELS: Record<Topic, string> = {
  billing: "Billing",
  technical: "Technical",
  account: "Account",
  other: "Other",
};

export const PRIORITY_LABELS: Record<Priority, string> = {
  low: "Low",
  normal: "Normal",
  high: "High",
  urgent: "Urgent",
};

export const STATUS_LABELS: Record<Status, string> = {
  new: "New",
  open: "Open",
  pending: "Pending",
  escalated: "Escalated",
  solved: "Solved",
  closed: "Closed",
};

export const SLA_HOURS: Record<Priority, number> = {
  urgent: 1,
  high: 4,
  normal: 24,
  low: 72,
};

const PRIORITY_RANK: Record<Priority, number> = {
  low: 0,
  normal: 1,
  high: 2,
  urgent: 3,
};

const TOPIC_WORDS: Record<Exclude<Topic, "other">, string[]> = {
  billing: ["refund", "invoice", "charge", "payment", "billing", "chargeback", "subscription", "receipt"],
  technical: ["down", "outage", "error", "bug", "api", "crash", "timeout", "webhook", "latency"],
  account: ["login", "password", "account", "access", "mfa", "email", "username"],
};

export const BUILTIN_ROUTES: { keyword: string; priority: Priority; topic?: Topic }[] = [
  { keyword: "refund", priority: "high", topic: "billing" },
  { keyword: "down", priority: "urgent", topic: "technical" },
  { keyword: "legal", priority: "urgent" },
];

export const ANGER_KEYWORDS = ["furious", "lawyer", "chargeback"] as const;

const KEYWORD_TOPIC: Record<string, Topic> = {
  refund: "billing",
  invoice: "billing",
  chargeback: "billing",
  payment: "billing",
  billing: "billing",
  down: "technical",
  outage: "technical",
  error: "technical",
  bug: "technical",
  api: "technical",
  login: "account",
  password: "account",
  account: "account",
};

export function isTopic(value: string): value is Topic {
  return (TOPICS as readonly string[]).includes(value);
}

export function isPriority(value: string): value is Priority {
  return (PRIORITIES as readonly string[]).includes(value);
}

export function isStatus(value: string): value is Status {
  return (STATUSES as readonly string[]).includes(value);
}

export function hasKeyword(text: string, keyword: string) {
  const escaped = keyword.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (!escaped) return false;
  const pattern = new RegExp(`\\b${escaped}(?:s|ed|ing|ly)?\\b`, "i");
  return pattern.test(text);
}

export function detectTopic(text: string): Topic {
  const order = ["technical", "billing", "account"] as const;
  let best: Topic = "other";
  let bestScore = 0;
  for (const topic of order) {
    const score = TOPIC_WORDS[topic].reduce(
      (total, word) => total + (hasKeyword(text, word) ? 1 : 0),
      0,
    );
    if (score > bestScore) {
      best = topic;
      bestScore = score;
    }
  }
  return best;
}

export function raisePriority(current: Priority, next: Priority): Priority {
  return PRIORITY_RANK[next] > PRIORITY_RANK[current] ? next : current;
}

export function topicForKeyword(keyword: string): Topic | undefined {
  return KEYWORD_TOPIC[keyword.toLowerCase()];
}

export function slaDueFrom(priority: Priority, from = new Date()) {
  return new Date(from.getTime() + SLA_HOURS[priority] * 60 * 60 * 1000);
}

export function renderMacro(
  body: string,
  vars: { name: string; subject: string; ticket: string },
) {
  return body
    .replaceAll("{{name}}", vars.name)
    .replaceAll("{{subject}}", vars.subject)
    .replaceAll("{{ticket}}", vars.ticket);
}

export const OPEN_STATUSES: Status[] = ["new", "open", "pending", "escalated"];
