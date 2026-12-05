export function ticketLabel(number: number) {
  return `#${String(number).padStart(4, "0")}`;
}

export function formatWhen(date: Date, timeZone = "UTC") {
  const zone = timeZone || "UTC";
  try {
    return new Intl.DateTimeFormat("en-US", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: zone,
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat("en-US", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "UTC",
    }).format(date);
  }
}

export function slaPhrase(due: Date, now = new Date()) {
  const delta = due.getTime() - now.getTime();
  const abs = Math.abs(delta);
  const minutes = Math.max(1, Math.round(abs / 60000));
  const hours = Math.round(abs / 3600000);
  const label =
    hours >= 36 ? `${Math.round(hours / 24)}d` : hours >= 2 ? `${hours}h` : `${minutes}m`;
  return delta < 0 ? `Overdue ${label}` : `Due in ${label}`;
}

export function money(cents: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function parseFeatures(raw: string) {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed) && parsed.every((item) => typeof item === "string")) {
      return parsed;
    }
  } catch {
    return raw
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
  }
  return [];
}

export function safeNextPath(value: string, fallback: string) {
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
  if (value.startsWith("/api") || value.startsWith("/login")) return fallback;
  return value;
}
