import {
  isPriority,
  isStatus,
  isTopic,
  PRIORITY_LABELS,
  STATUS_LABELS,
  TOPIC_LABELS,
} from "@/lib/routing-rules";

const statusTone: Record<string, string> = {
  new: "badge-info",
  open: "badge-ok",
  pending: "badge-warn",
  escalated: "badge-danger",
  solved: "badge-ok",
  closed: "badge-neutral",
};

const priorityTone: Record<string, string> = {
  low: "badge-neutral",
  normal: "badge-info",
  high: "badge-warn",
  urgent: "badge-danger",
};

export function StatusBadge({ value }: { value: string }) {
  const label = isStatus(value) ? STATUS_LABELS[value] : value;
  return <span className={`badge ${statusTone[value] ?? "badge-neutral"}`}>{label}</span>;
}

export function PriorityBadge({ value }: { value: string }) {
  const label = isPriority(value) ? PRIORITY_LABELS[value] : value;
  return <span className={`badge ${priorityTone[value] ?? "badge-neutral"}`}>{label}</span>;
}

export function TopicBadge({ value }: { value: string }) {
  const label = isTopic(value) ? TOPIC_LABELS[value] : value;
  return <span className="badge badge-neutral">{label}</span>;
}
