import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { Forbidden } from "@/components/forbidden";
import { PriorityBadge, StatusBadge, TopicBadge } from "@/components/badges";
import { requireDesk } from "@/lib/auth";
import { formatWhen, slaPhrase, ticketLabel } from "@/lib/format";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { PRIORITIES, PRIORITY_LABELS, STATUSES, STATUS_LABELS } from "@/lib/routing-rules";
import {
  applyMacroAction,
  assignTicketAction,
  internalNoteAction,
  staffReplyAction,
  workflowAction,
} from "@/server/ticket-actions";

export default async function DeskTicketPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireDesk();
  if (!hasPermission(user, "tickets.read")) return <Forbidden action="reading tickets" />;
  const { id } = await params;
  const ticket = await prisma.ticket.findUnique({
    where: { id },
    include: {
      customer: true,
      assignee: { select: { id: true, name: true } },
      messages: { orderBy: { createdAt: "asc" }, include: { author: { select: { id: true, name: true } } } },
    },
  });
  if (!ticket) notFound();
  const [agents, macros, routeLog] = await Promise.all([
    prisma.user.findMany({
      where: { active: true, role: { name: { not: "USER" } } },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.macro.findMany({ where: { active: true, topic: ticket.topic }, orderBy: { title: "asc" } }),
    prisma.auditLog.findFirst({
      where: { entity: "Ticket", entityId: ticket.id, action: "ticket.routed" },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  const suggestion = macros[0];
  return (
    <>
      <header className="page-intro">
        <p className="kicker">{ticketLabel(ticket.number)}</p>
        <h1>{ticket.subject}</h1>
        <div className="header-actions">
          <TopicBadge value={ticket.topic} />
          <PriorityBadge value={ticket.priority} />
          <StatusBadge value={ticket.status} />
        </div>
        <p className="fine">
          {ticket.customer.name} · {ticket.customer.email} · {slaPhrase(ticket.slaDueAt)} · due {formatWhen(ticket.slaDueAt)}
        </p>
      </header>
      <div className="ticket-layout">
        <section className="thread" aria-label="Thread">
          {ticket.messages.map((message) => (
            <article key={message.id} className={message.internalNote ? "bubble internal" : "bubble"}>
              <header>
                <span>
                  {message.author.name}
                  {message.internalNote ? " · Internal note" : ""}
                </span>
                <time dateTime={message.createdAt.toISOString()}>{formatWhen(message.createdAt)}</time>
              </header>
              <p style={{ whiteSpace: "pre-wrap" }}>{message.body}</p>
            </article>
          ))}
          {hasPermission(user, "tickets.reply") ? (
            <ActionForm action={staffReplyAction} className="card card-pad form-grid" submitLabel="Send public reply">
              <input type="hidden" name="ticketId" value={ticket.id} />
              <label className="field">
                Public reply
                <textarea className="textarea" name="body" required maxLength={5000} />
              </label>
            </ActionForm>
          ) : null}
          {hasPermission(user, "tickets.note") ? (
            <ActionForm action={internalNoteAction} className="card card-pad form-grid" submitLabel="Save internal note" submitClassName="btn">
              <input type="hidden" name="ticketId" value={ticket.id} />
              <label className="field">
                Internal note
                <textarea className="textarea" name="body" required maxLength={5000} />
              </label>
              <p className="hint">Customers never see internal notes, and they do not change routing.</p>
            </ActionForm>
          ) : null}
        </section>
        <aside className="form-grid">
          {suggestion && hasPermission(user, "macros.read") ? (
            <section className="card card-pad">
              <p className="kicker">Suggested macro</p>
              <h2 className="serif" style={{ fontSize: "1.4rem", margin: "0.2rem 0" }}>
                {suggestion.title}
              </h2>
              <p style={{ whiteSpace: "pre-wrap" }}>{suggestion.body}</p>
              {hasPermission(user, "macros.apply") ? (
                <ActionForm action={applyMacroAction} submitLabel="Apply macro" >
                  <input type="hidden" name="ticketId" value={ticket.id} />
                  <input type="hidden" name="macroId" value={suggestion.id} />
                </ActionForm>
              ) : null}
            </section>
          ) : (
            <section className="card card-pad">
              <p>No active macro for this topic yet.</p>
            </section>
          )}
          {macros.length > 1 && hasPermission(user, "macros.apply") ? (
            <ActionForm action={applyMacroAction} className="card card-pad form-grid" submitLabel="Apply selected macro" submitClassName="btn">
              <input type="hidden" name="ticketId" value={ticket.id} />
              <label className="field">
                Other macros for this topic
                <select className="select" name="macroId" defaultValue={macros[1]?.id ?? suggestion?.id}>
                  {macros.map((macro) => (
                    <option key={macro.id} value={macro.id}>
                      {macro.title}
                    </option>
                  ))}
                </select>
              </label>
            </ActionForm>
          ) : null}
          {hasPermission(user, "tickets.assign") ? (
            <ActionForm action={assignTicketAction} className="card card-pad form-grid" submitLabel="Save assignee" submitClassName="btn">
              <input type="hidden" name="ticketId" value={ticket.id} />
              <label className="field">
                Assignee
                <select className="select" name="assigneeId" defaultValue={ticket.assigneeId ?? ""}>
                  <option value="">Unassigned</option>
                  {agents.map((agent) => (
                    <option key={agent.id} value={agent.id}>
                      {agent.name}
                    </option>
                  ))}
                </select>
              </label>
            </ActionForm>
          ) : null}
          {hasPermission(user, "tickets.assign") ? (
            <ActionForm action={assignTicketAction} submitLabel="Assign to me" submitClassName="btn btn-small">
              <input type="hidden" name="ticketId" value={ticket.id} />
              <input type="hidden" name="assigneeId" value={user.id} />
            </ActionForm>
          ) : null}
          {hasPermission(user, "tickets.status") ? (
            <ActionForm action={workflowAction} className="card card-pad form-grid" submitLabel="Update workflow" submitClassName="btn">
              <input type="hidden" name="ticketId" value={ticket.id} />
              <label className="field">
                Status
                <select className="select" name="status" defaultValue={ticket.status}>
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {STATUS_LABELS[status]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                Priority
                <select className="select" name="priority" defaultValue={ticket.priority}>
                  {PRIORITIES.map((priority) => (
                    <option key={priority} value={priority}>
                      {PRIORITY_LABELS[priority]}
                    </option>
                  ))}
                </select>
              </label>
              <p className="hint">Urgent priority, or an SLA that is already past, escalates the ticket when auto-escalate is on.</p>
            </ActionForm>
          ) : null}
          {routeLog?.meta ? (
            <section className="card card-pad">
              <p className="kicker">Last routing pass</p>
              <p className="fine">{formatWhen(routeLog.createdAt)}</p>
              <pre style={{ whiteSpace: "pre-wrap", fontSize: "0.8rem" }}>{routeLog.meta}</pre>
            </section>
          ) : null}
        </aside>
      </div>
    </>
  );
}
