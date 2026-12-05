import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { requireCustomer } from "@/lib/auth";
import { formatWhen } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { markAllNotificationsReadAction, markNotificationReadAction } from "@/server/notification-actions";

export default async function CustomerNotificationsPage() {
  const user = await requireCustomer();
  const zone = user.customerProfile?.timezone || "UTC";
  const notes = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return (
    <>
      <header className="page-intro">
        <h1>Updates</h1>
        <p>Replies from the desk show up here. Nothing is emailed.</p>
      </header>
      <ActionForm action={markAllNotificationsReadAction} submitLabel="Mark all read" submitClassName="btn" />
      <div className="thread" style={{ marginTop: "1rem" }}>
        {notes.length === 0 ? <p className="card card-pad">No updates yet.</p> : null}
        {notes.map((note) => (
          <article key={note.id} className="card card-pad">
            <header className="desk-top">
              <strong>{note.title}</strong>
              <span className="fine">{formatWhen(note.createdAt, zone)}</span>
            </header>
            <p>{note.body}</p>
            <div className="header-actions" style={{ marginTop: "0.6rem" }}>
              {note.href ? <Link href={note.href}>Open</Link> : null}
              {note.read ? (
                <span className="badge badge-neutral">Read</span>
              ) : (
                <ActionForm action={markNotificationReadAction} submitLabel="Mark read" submitClassName="btn btn-small">
                  <input type="hidden" name="id" value={note.id} />
                </ActionForm>
              )}
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
