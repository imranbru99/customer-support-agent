import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { PriorityBadge, StatusBadge, TopicBadge } from "@/components/badges";
import { requireCustomer } from "@/lib/auth";
import { formatWhen, slaPhrase, ticketLabel } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { customerReplyAction } from "@/server/ticket-actions";

export default async function CustomerTicketPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireCustomer();
  const zone = user.customerProfile?.timezone || "UTC";
  const ticket = await prisma.ticket.findFirst({
    where: { id, customerId: user.id },
    include: {
      messages: {
        where: { internalNote: false },
        orderBy: { createdAt: "asc" },
        include: { author: { select: { name: true, id: true } } },
      },
    },
  });
  if (!ticket) notFound();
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
        <p className="fine" style={{ marginTop: "0.5rem" }}>
          {slaPhrase(ticket.slaDueAt)} · due {formatWhen(ticket.slaDueAt, zone)}
        </p>
      </header>
      {ticket.status === "escalated" ? (
        <p className="alert alert-danger" role="status">
          This ticket is escalated. A person on the desk has been notified.
        </p>
      ) : null}
      <section className="thread" aria-label="Conversation">
        {ticket.messages.map((message) => (
          <article key={message.id} className="bubble">
            <header>
              <span>{message.author.id === user.id ? "You" : message.author.name}</span>
              <time dateTime={message.createdAt.toISOString()}>{formatWhen(message.createdAt, zone)}</time>
            </header>
            <p style={{ whiteSpace: "pre-wrap" }}>{message.body}</p>
          </article>
        ))}
      </section>
      <div style={{ marginTop: "1rem" }}>
      <ActionForm action={customerReplyAction} className="card card-pad form-grid" submitLabel="Send reply">
        <input type="hidden" name="ticketId" value={ticket.id} />
        <label className="field">
          Reply
          <textarea className="textarea" name="body" required maxLength={5000} />
        </label>
        {ticket.status === "solved" || ticket.status === "closed" ? (
          <p className="hint">A reply reopens this ticket and runs routing again.</p>
        ) : (
          <p className="hint">A reply runs routing again and can raise priority.</p>
        )}
      </ActionForm>
      </div>
    </>
  );
}
