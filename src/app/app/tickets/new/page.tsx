import { ActionForm } from "@/components/action-form";
import { TOPIC_LABELS, TOPICS } from "@/lib/routing-rules";
import { createTicketAction } from "@/server/ticket-actions";

export default function NewTicketPage() {
  return (
    <>
      <header className="page-intro">
        <h1>Open a ticket</h1>
        <p>
          After you send this, a routing job sets priority and the SLA clock. Words such as refund, down, and legal raise priority. Furious, lawyer, and chargeback escalate the thread to a person.
        </p>
      </header>
      <ActionForm action={createTicketAction} className="card card-pad form-grid" submitLabel="Send ticket" pendingLabel="Routing…">
        <label className="field">
          Subject
          <input className="input" name="subject" required minLength={5} maxLength={140} />
        </label>
        <label className="field">
          Topic
          <select className="select" name="topic" defaultValue="other" required>
            {TOPICS.map((topic) => (
              <option key={topic} value={topic}>
                {TOPIC_LABELS[topic]}
              </option>
            ))}
          </select>
          <span className="hint">The router can change this when your words point somewhere else.</span>
        </label>
        <label className="field">
          What happened
          <textarea className="textarea" name="body" required minLength={10} maxLength={5000} />
        </label>
      </ActionForm>
    </>
  );
}
