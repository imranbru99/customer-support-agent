import { audit } from "@/lib/audit";
import { notifyDesk } from "@/lib/notify";
import { prisma } from "@/lib/prisma";
import {
  ANGER_KEYWORDS,
  BUILTIN_ROUTES,
  detectTopic,
  hasKeyword,
  isPriority,
  isStatus,
  isTopic,
  raisePriority,
  slaDueFrom,
  topicForKeyword,
  type Priority,
  type Status,
  type Topic,
} from "@/lib/routing-rules";
import { ticketLabel } from "@/lib/format";
import { getFlags } from "@/lib/settings";

const TERMINAL: Status[] = ["solved", "closed"];

export async function routeTicket(ticketId: string) {
  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    include: {
      customer: { select: { name: true } },
      messages: {
        where: { internalNote: false },
        select: { body: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  if (!ticket) throw new Error("Ticket no longer exists.");

  const text = [ticket.subject, ...ticket.messages.map((message) => message.body)].join("\n");
  const flags = await getFlags();
  let priority: Priority = isPriority(ticket.priority) ? ticket.priority : "normal";
  let topic: Topic = isTopic(ticket.topic) ? ticket.topic : "other";

  if (flags.smartRoutingEnabled) {
    if (ticket.status === "new") priority = "normal";
    const detected = detectTopic(text);
    if (detected !== "other") topic = detected;
    const rules = await prisma.escalationRule.findMany({
      where: { active: true },
      orderBy: { createdAt: "asc" },
    });
    for (const rule of rules) {
      if (!hasKeyword(text, rule.keyword) || !isPriority(rule.targetPriority)) continue;
      priority = raisePriority(priority, rule.targetPriority);
      const mapped = topicForKeyword(rule.keyword);
      if (mapped) topic = mapped;
    }
    for (const builtin of BUILTIN_ROUTES) {
      if (!hasKeyword(text, builtin.keyword)) continue;
      priority = raisePriority(priority, builtin.priority);
      if (builtin.topic) topic = builtin.topic;
    }
  }

  const slaDueAt = slaDueFrom(priority, ticket.createdAt);
  let status: Status = isStatus(ticket.status) ? ticket.status : "new";
  const anger = ANGER_KEYWORDS.some((keyword) => hasKeyword(text, keyword));
  const breached = slaDueAt.getTime() <= Date.now();
  const terminal = TERMINAL.includes(status);
  let escalatedNow = false;
  if (!terminal && flags.autoEscalateEnabled && (priority === "urgent" || anger || breached)) {
    if (status !== "escalated") escalatedNow = true;
    status = "escalated";
  } else if (status === "new") {
    status = "open";
  }

  await prisma.ticket.update({
    where: { id: ticket.id },
    data: { topic, priority, status, slaDueAt },
  });

  if (escalatedNow) {
    const reasons = [
      priority === "urgent" ? "urgent priority" : null,
      anger ? "anger language" : null,
      breached ? "SLA breach" : null,
    ].filter(Boolean);
    await notifyDesk({
      title: "Ticket escalated",
      body: `${ticketLabel(ticket.number)} ${ticket.subject} needs a person (${reasons.join(", ")}).`,
      href: `/admin/tickets/${ticket.id}`,
      dedupeHours: 24,
    });
  }

  await audit({
    actorId: null,
    action: "ticket.routed",
    entity: "Ticket",
    entityId: ticket.id,
    meta: {
      topic,
      priority,
      status,
      smartRoutingEnabled: flags.smartRoutingEnabled,
      autoEscalateEnabled: flags.autoEscalateEnabled,
      anger,
      breached,
    },
  });

  return { topic, priority, status, slaDueAt, escalatedNow };
}

export async function sweepSlas() {
  const flags = await getFlags();
  if (!flags.autoEscalateEnabled) return 0;
  const due = await prisma.ticket.findMany({
    where: {
      status: { in: ["new", "open", "pending"] },
      slaDueAt: { lt: new Date() },
    },
    include: { customer: { select: { name: true } } },
  });
  for (const ticket of due) {
    await prisma.ticket.update({
      where: { id: ticket.id },
      data: { status: "escalated" },
    });
    await notifyDesk({
      title: "Ticket escalated",
      body: `${ticketLabel(ticket.number)} ${ticket.subject} passed its SLA.`,
      href: `/admin/tickets/${ticket.id}`,
      dedupeHours: 24,
    });
    await audit({
      actorId: null,
      action: "ticket.sla_breach",
      entity: "Ticket",
      entityId: ticket.id,
      meta: { previousStatus: ticket.status },
    });
  }
  return due.length;
}
