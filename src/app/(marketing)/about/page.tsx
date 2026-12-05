import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About",
  description: "Why Customer Support Agent keeps routing, macros, and escalation in one desk.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <article className="wrap section prose" style={{ maxWidth: "46rem" }}>
      <p className="kicker">About</p>
      <h1>A desk for the moment a shared inbox stops being enough.</h1>
      <p>
        Customer Support Agent is a single workspace for customers, agents, and administrators. A customer opens a ticket and keeps the whole story in one thread. An agent answers with a macro when the situation is familiar, and writes a fresh reply when it is not. An administrator decides who can assign work, edit roles, or delete an account.
      </p>
      <p>
        The router is ordinary code, not a black box. It reads the subject and the public messages, matches keywords, and writes priority, topic, and an SLA due time back onto the ticket. Urgent priority, a short list of anger words, or a clock that has already run out moves the ticket to escalated and leaves a notification for every active person on the desk.
      </p>
      <p>
        Those steps run through a Job table. Creating a ticket enqueues TICKET_ROUTE. The same processor runs from the command line and from a button on the jobs page. A later language model can sit behind that queue as another job type. The thread, the macro, and the human escalation path stay where they are.
      </p>
      <p>
        Internal notes never leave the desk. Customers do not see them. Permissions live in the database, so a staff account can run the queue without being allowed to rewrite roles or delete people.
      </p>
      <p className="fine">This deployment stores data in SQLite on the machine that runs it. There is no outbound email vendor and no card checkout.</p>
    </article>
  );
}
