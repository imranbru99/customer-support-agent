"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { audit } from "@/lib/audit";
import type { ActionState } from "@/lib/action-state";
import { actorWith, requireCustomer } from "@/lib/auth";
import { field, firstIssue } from "@/lib/form";
import { ticketLabel } from "@/lib/format";
import { enqueueJob, processPendingJobs } from "@/lib/jobs";
import { notifyDesk, notifyUsers } from "@/lib/notify";
import { prisma } from "@/lib/prisma";
import { renderMacro, slaDueFrom, type Status } from "@/lib/routing-rules";
import { getFlags } from "@/lib/settings";
import { messageSchema, ticketCreateSchema, workflowSchema } from "@/lib/validators";

function touchTicket(id: string) {
  revalidatePath("/admin");
  revalidatePath("/admin/queue");
  revalidatePath(`/admin/tickets/${id}`);
  revalidatePath("/app");
  revalidatePath("/app/tickets");
  revalidatePath(`/app/tickets/${id}`);
  revalidatePath("/app/notifications");
  revalidatePath("/admin/notifications");
}

async function drain() {
  try {
    await processPendingJobs();
  } catch {
    return;
  }
}

export async function createTicketAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireCustomer();
  const parsed = ticketCreateSchema.safeParse({
    subject: field(formData, "subject"),
    topic: field(formData, "topic"),
    body: field(formData, "body"),
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };

  const ticket = await prisma.$transaction(async (tx) => {
    const latest = await tx.ticket.findFirst({ orderBy: { number: "desc" }, select: { number: true } });
    const created = await tx.ticket.create({
      data: {
        number: (latest?.number ?? 1000) + 1,
        subject: parsed.data.subject,
        topic: parsed.data.topic,
        priority: "normal",
        status: "new",
        slaDueAt: slaDueFrom("normal"),
        customerId: user.id,
        messages: {
          create: {
            body: parsed.data.body,
            authorId: user.id,
            internalNote: false,
          },
        },
      },
    });
    await tx.job.create({
      data: {
        type: "TICKET_ROUTE",
        payload: JSON.stringify({ ticketId: created.id }),
        status: "pending",
      },
    });
    return created;
  });
  await audit({
    actorId: user.id,
    action: "ticket.create",
    entity: "Ticket",
    entityId: ticket.id,
    meta: { subject: ticket.subject, topic: ticket.topic },
  });
  await drain();
  touchTicket(ticket.id);
  redirect(`/app/tickets/${ticket.id}`);
}

export async function customerReplyAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireCustomer();
  const ticketId = field(formData, "ticketId");
  const parsed = messageSchema.safeParse({ body: field(formData, "body") });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const ticket = await prisma.ticket.findFirst({
    where: { id: ticketId, customerId: user.id },
  });
  if (!ticket) return { error: "That ticket is not on your account." };

  await prisma.ticketMessage.create({
    data: { ticketId, body: parsed.data.body, authorId: user.id, internalNote: false },
  });
  if (ticket.status === "solved" || ticket.status === "closed") {
    await prisma.ticket.update({ where: { id: ticketId }, data: { status: "open" } });
  }
  await enqueueJob("TICKET_ROUTE", { ticketId });
  await audit({ actorId: user.id, action: "ticket.reply", entity: "Ticket", entityId: ticketId });
  if (ticket.assigneeId) {
    await notifyUsers([ticket.assigneeId], {
      title: "Customer reply",
      body: `${ticketLabel(ticket.number)} has a new customer message.`,
      href: `/admin/tickets/${ticket.id}`,
    });
  } else {
    await notifyDesk({
      title: "Customer reply",
      body: `${ticketLabel(ticket.number)} has a new customer message and no assignee.`,
      href: `/admin/tickets/${ticket.id}`,
      dedupeHours: 1,
    });
  }
  await drain();
  touchTicket(ticketId);
  return { ok: "Reply sent. Routing ran again on this thread." };
}

export async function staffReplyAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("tickets.reply");
  if (!gate.user) return { error: gate.error };
  const ticketId = field(formData, "ticketId");
  const parsed = messageSchema.safeParse({ body: field(formData, "body") });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    include: { customer: { select: { id: true } } },
  });
  if (!ticket) return { error: "Ticket not found." };
  await prisma.ticketMessage.create({
    data: { ticketId, body: parsed.data.body, authorId: gate.user.id, internalNote: false },
  });
  if (ticket.status === "new") {
    await prisma.ticket.update({ where: { id: ticketId }, data: { status: "open" } });
  }
  await notifyUsers([ticket.customerId], {
    title: "New reply on your ticket",
    body: `${ticketLabel(ticket.number)} ${ticket.subject}`,
    href: `/app/tickets/${ticket.id}`,
  });
  await audit({ actorId: gate.user.id, action: "ticket.reply", entity: "Ticket", entityId: ticketId });
  touchTicket(ticketId);
  return { ok: "Reply posted to the customer." };
}

export async function internalNoteAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("tickets.note");
  if (!gate.user) return { error: gate.error };
  const ticketId = field(formData, "ticketId");
  const parsed = messageSchema.safeParse({ body: field(formData, "body") });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const ticket = await prisma.ticket.findUnique({ where: { id: ticketId }, select: { id: true } });
  if (!ticket) return { error: "Ticket not found." };
  await prisma.ticketMessage.create({
    data: { ticketId, body: parsed.data.body, authorId: gate.user.id, internalNote: true },
  });
  await audit({ actorId: gate.user.id, action: "ticket.note", entity: "Ticket", entityId: ticketId });
  touchTicket(ticketId);
  return { ok: "Internal note saved. The customer cannot see it." };
}

export async function assignTicketAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("tickets.assign");
  if (!gate.user) return { error: gate.error };
  const ticketId = field(formData, "ticketId");
  const assigneeId = field(formData, "assigneeId");
  const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
  if (!ticket) return { error: "Ticket not found." };
  if (assigneeId) {
    const assignee = await prisma.user.findFirst({
      where: { id: assigneeId, active: true, role: { name: { not: "USER" } } },
    });
    if (!assignee) return { error: "Choose an active desk member." };
  }
  await prisma.ticket.update({
    where: { id: ticketId },
    data: { assigneeId: assigneeId || null },
  });
  await audit({
    actorId: gate.user.id,
    action: "ticket.assign",
    entity: "Ticket",
    entityId: ticketId,
    meta: { assigneeId: assigneeId || null },
  });
  touchTicket(ticketId);
  return { ok: assigneeId ? "Assignee updated." : "Ticket is unassigned." };
}

export async function workflowAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("tickets.status");
  if (!gate.user) return { error: gate.error };
  const ticketId = field(formData, "ticketId");
  const parsed = workflowSchema.safeParse({
    status: field(formData, "status"),
    priority: field(formData, "priority"),
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
  if (!ticket) return { error: "Ticket not found." };
  const flags = await getFlags();
  let status: Status = parsed.data.status;
  const slaDueAt = slaDueFrom(parsed.data.priority, ticket.createdAt);
  const breached = slaDueAt.getTime() <= Date.now();
  const terminal = status === "solved" || status === "closed";
  let note = "Status and priority saved.";
  if (
    !terminal &&
    flags.autoEscalateEnabled &&
    status !== "escalated" &&
    (parsed.data.priority === "urgent" || breached)
  ) {
    status = "escalated";
    note = breached
      ? "The SLA clock is already past, so the ticket was escalated."
      : "Urgent priority escalates the ticket while auto-escalate is on.";
  }
  await prisma.ticket.update({
    where: { id: ticketId },
    data: { status, priority: parsed.data.priority, slaDueAt },
  });
  if (status === "escalated" && ticket.status !== "escalated") {
    await notifyDesk({
      title: "Ticket escalated",
      body: `${ticketLabel(ticket.number)} ${ticket.subject} was escalated from the desk.`,
      href: `/admin/tickets/${ticket.id}`,
      dedupeHours: 24,
    });
  }
  await audit({
    actorId: gate.user.id,
    action: "ticket.status",
    entity: "Ticket",
    entityId: ticketId,
    meta: { status, priority: parsed.data.priority },
  });
  touchTicket(ticketId);
  return { ok: note };
}

export async function applyMacroAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("macros.apply");
  if (!gate.user) return { error: gate.error };
  const ticketId = field(formData, "ticketId");
  const macroId = field(formData, "macroId");
  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    include: { customer: { select: { id: true, name: true } } },
  });
  if (!ticket) return { error: "Ticket not found." };
  const macro = await prisma.macro.findFirst({ where: { id: macroId, active: true } });
  if (!macro) return { error: "That macro is not available." };
  const body = renderMacro(macro.body, {
    name: ticket.customer.name,
    subject: ticket.subject,
    ticket: ticketLabel(ticket.number),
  }).trim();
  if (!body) return { error: "That macro rendered an empty reply." };
  await prisma.ticketMessage.create({
    data: { ticketId, body, authorId: gate.user.id, internalNote: false },
  });
  if (ticket.status === "new") {
    await prisma.ticket.update({ where: { id: ticketId }, data: { status: "open" } });
  }
  await notifyUsers([ticket.customer.id], {
    title: "New reply on your ticket",
    body: `${ticketLabel(ticket.number)} ${ticket.subject}`,
    href: `/app/tickets/${ticket.id}`,
  });
  await audit({
    actorId: gate.user.id,
    action: "ticket.macro",
    entity: "Ticket",
    entityId: ticketId,
    meta: { macroId: macro.id, title: macro.title },
  });
  touchTicket(ticketId);
  return { ok: `Inserted “${macro.title}” as a public reply.` };
}
