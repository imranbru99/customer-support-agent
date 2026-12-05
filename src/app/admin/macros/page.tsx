import { ActionForm, SubmitButton } from "@/components/action-form";
import { Forbidden } from "@/components/forbidden";
import { requireDesk } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { TOPIC_LABELS, TOPICS } from "@/lib/routing-rules";
import { deleteMacroAction, saveMacroAction } from "@/server/desk-actions";

export default async function MacrosPage() {
  const user = await requireDesk();
  if (!hasPermission(user, "macros.read") && !hasPermission(user, "macros.manage")) {
    return <Forbidden action="viewing macros" />;
  }
  const macros = await prisma.macro.findMany({ orderBy: [{ topic: "asc" }, { title: "asc" }] });
  const canEdit = hasPermission(user, "macros.manage");
  return (
    <>
      <header className="page-intro">
        <h1>Macros</h1>
        <p>Use {"{{name}}"}, {"{{subject}}"}, and {"{{ticket}}"} in the body. The desk suggests the first active macro for a ticket topic.</p>
      </header>
      {canEdit ? (
        <ActionForm action={saveMacroAction} className="card card-pad form-grid" submitLabel="Create macro">
          <label className="field">
            Title
            <input className="input" name="title" required maxLength={80} />
          </label>
          <label className="field">
            Topic
            <select className="select" name="topic" defaultValue="other">
              {TOPICS.map((topic) => (
                <option key={topic} value={topic}>
                  {TOPIC_LABELS[topic]}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Body
            <textarea className="textarea" name="body" required minLength={10} />
          </label>
          <label className="check">
            <input type="checkbox" name="active" defaultChecked /> Active
          </label>
        </ActionForm>
      ) : null}
      <div className="form-grid" style={{ marginTop: "1rem" }}>
        {macros.map((macro) => (
          <article key={macro.id} className="card card-pad">
            {canEdit ? (
              <ActionForm action={saveMacroAction} className="form-grid" submitLabel="Save macro" submitClassName="btn">
                <input type="hidden" name="id" value={macro.id} />
                <label className="field">
                  Title
                  <input className="input" name="title" required defaultValue={macro.title} />
                </label>
                <label className="field">
                  Topic
                  <select className="select" name="topic" defaultValue={macro.topic}>
                    {TOPICS.map((topic) => (
                      <option key={topic} value={topic}>
                        {TOPIC_LABELS[topic]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  Body
                  <textarea className="textarea" name="body" required defaultValue={macro.body} />
                </label>
                <label className="check">
                  <input type="checkbox" name="active" defaultChecked={macro.active} /> Active
                </label>
              </ActionForm>
            ) : (
              <>
                <h2>{macro.title}</h2>
                <p className="fine">{TOPIC_LABELS[macro.topic as keyof typeof TOPIC_LABELS] ?? macro.topic}</p>
                <p style={{ whiteSpace: "pre-wrap" }}>{macro.body}</p>
              </>
            )}
            {canEdit ? (
              <ActionForm action={deleteMacroAction} confirmMessage="Delete this macro?" submitLabel="">
                <input type="hidden" name="id" value={macro.id} />
                <SubmitButton label="Delete" className="btn btn-danger btn-small" pendingLabel="Deleting…" />
              </ActionForm>
            ) : null}
          </article>
        ))}
      </div>
    </>
  );
}
