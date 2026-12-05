import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Forbidden } from "@/components/forbidden";
import { requireDesk } from "@/lib/auth";
import { formatWhen } from "@/lib/format";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { markAllNotificationsReadAction, markNotificationReadAction } from "@/server/notification-actions";

export default async function AdminNotificationsPage() {
  const user = await requireDesk();
  if (!hasPermission(user, "notifications.read")) return <Forbidden action="reading notifications" />;
  const notes = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return (
    <>
      <header className="page-intro">
        <h1>Notifications</h1>
        <p>Escalations and customer replies for your account. They stay in the app.</p>
      </header>
      <ActionForm action={markAllNotificationsReadAction} submitLabel="Mark all read" submitClassName="btn" />
      <div className="thread" style={{ marginTop: "1rem" }}>
        {notes.length === 0 ? <p className="card card-pad">No notifications yet.</p> : null}
        {notes.map((note) => (
          <article key={note.id} className="card card-pad">
            <div className="desk-top">
              <strong>{note.title}</strong>
              <span className="fine">{formatWhen(note.createdAt)}</span>
            </div>
            <p>{note.body}</p>
            <div className="header-actions" style={{ marginTop: "0.5rem" }}>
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
