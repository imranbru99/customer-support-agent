import { ActionForm, SubmitButton } from "@/components/action-form";
import { Forbidden } from "@/components/forbidden";
import { requireDesk } from "@/lib/auth";
import { formatWhen } from "@/lib/format";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { deleteContactAction } from "@/server/content-actions";

export default async function MessagesPage() {
  const user = await requireDesk();
  if (!hasPermission(user, "messages.read")) return <Forbidden action="reading contact messages" />;
  const messages = await prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <>
      <header className="page-intro">
        <h1>Contact messages</h1>
        <p>Notes sent from the public contact form.</p>
      </header>
      <div className="form-grid">
        {messages.length === 0 ? <p className="card card-pad">No messages yet.</p> : null}
        {messages.map((message) => (
          <article key={message.id} className="card card-pad">
            <p className="kicker">{formatWhen(message.createdAt)}</p>
            <h2>{message.subject}</h2>
            <p>
              {message.name} · {message.email}
              {message.company ? ` · ${message.company}` : ""}
            </p>
            <p style={{ whiteSpace: "pre-wrap", marginTop: "0.6rem" }}>{message.body}</p>
            <ActionForm action={deleteContactAction} confirmMessage="Remove this message?" submitLabel="">
              <input type="hidden" name="id" value={message.id} />
              <SubmitButton label="Remove" className="btn btn-danger btn-small" />
            </ActionForm>
          </article>
        ))}
      </div>
    </>
  );
}
