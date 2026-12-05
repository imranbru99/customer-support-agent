import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { site } from "@/lib/site";
import { OPEN_STATUSES } from "@/lib/routing-rules";

export const metadata: Metadata = {
  title: "Route the queue, keep the human",
  description: site.description,
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const [openCount, macroCount, quotes] = await Promise.all([
    prisma.ticket.count({ where: { status: { in: OPEN_STATUSES } } }),
    prisma.macro.count({ where: { active: true } }),
    prisma.testimonial.findMany({ where: { published: true }, orderBy: { sortOrder: "asc" }, take: 3 }),
  ]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: site.name,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    description: site.description,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className="wrap hero">
        <div>
          <p className="kicker">Support desk</p>
          <h1>The thread stays human. The routing does not wait.</h1>
          <p className="lede">
            Customers open a ticket and write in the thread. The desk suggests a macro, files the topic, and calls a person when the priority is urgent, the words are angry, or the SLA clock runs out.
          </p>
          <div className="hero-actions">
            <Link className="btn btn-primary" href="/register">
              Create a customer account
            </Link>
            <Link className="btn" href="/features">
              See how routing works
            </Link>
          </div>
          <p className="fine" style={{ marginTop: "1rem" }}>
            This workspace currently holds {openCount} open {openCount === 1 ? "ticket" : "tickets"} and {macroCount} active {macroCount === 1 ? "macro" : "macros"}.
          </p>
        </div>
        <article className="ticket-mock" aria-label="Example routed ticket">
          <header>
            <span className="kicker">Ticket 1042</span>
            <span className="badge badge-danger">Escalated</span>
          </header>
          <h2 className="serif" style={{ fontSize: "1.6rem", margin: "0.6rem 0" }}>
            Checkout API is down for EU cards
          </h2>
          <p className="fine">Topic Technical · Priority Urgent · SLA 1 hour</p>
          <p style={{ marginTop: "0.8rem" }}>
            Suggested macro: Outage acknowledgement. A staff notification is already on the desk because the word “down” marks the thread urgent.
          </p>
        </article>
      </section>

      <section className="wrap section">
        <h2>What happens after send</h2>
        <div className="card-grid">
          <article className="card card-pad">
            <p className="kicker">1</p>
            <h3>Open</h3>
            <p>The customer writes a subject and the story. A TICKET_ROUTE job is stored in the same table a future model reply would use.</p>
          </article>
          <article className="card card-pad">
            <p className="kicker">2</p>
            <h3>Route</h3>
            <p>Keywords such as refund, down, and legal set priority. Topic follows the language. The SLA due time is calculated from that priority.</p>
          </article>
          <article className="card card-pad">
            <p className="kicker">3</p>
            <h3>Escalate</h3>
            <p>Urgent priority, anger words such as furious, lawyer, or chargeback, or a breached SLA moves the ticket to escalated and notifies the desk.</p>
          </article>
        </div>
      </section>

      <section className="wrap section">
        <h2>From teams who run the desk</h2>
        <div className="card-grid">
          {quotes.map((quote) => (
            <figure key={quote.id} className="card card-pad">
              <blockquote className="quote">{quote.quote}</blockquote>
              <figcaption className="fine" style={{ marginTop: "0.8rem" }}>
                {quote.name}, {quote.role}, {quote.company}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="wrap section">
        <div className="card card-pad" style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "1rem", alignItems: "center" }}>
          <div>
            <h2>Start with a real ticket, not a slide.</h2>
            <p className="fine">Register as a customer, or sign in to the desk if you already have a staff account.</p>
          </div>
          <Link className="btn btn-primary" href="/contact">
            Talk to us about a workspace
          </Link>
        </div>
      </section>
    </>
  );
}
