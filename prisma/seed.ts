import { loadEnv } from "../src/lib/load-env";
import { PERMISSIONS, STAFF_DENIED } from "../src/lib/permissions";
import { slaDueFrom } from "../src/lib/routing-rules";

loadEnv();

const POST_ROUTING = `A shared inbox treats every message as equal until a person reads it. That is fine for a handful of notes a day. It falls apart when a checkout outage and a password question arrive in the same hour.

Customer Support Agent files the topic from the words the customer already used. Billing language such as refund or invoice lands in billing. An API that is down lands in technical. A password that will not reset lands in account. The customer can pick a topic too, and the router overrides it when the text is clearer than the menu.

Priority is separate from topic. The words refund, down, and legal raise priority to high or urgent even if someone turns the matching saved rule off. Active escalation rules can raise priority further. The router never lowers a priority that an agent already set, except on the first pass while the ticket is still new.

The SLA clock starts at the moment the ticket is created. Urgent work is due in one hour, high in four, normal in a day, and low in three days. Those hours are part of the product, not a setting you can accidentally zero out.

The pass runs as a TICKET_ROUTE job. Creating a ticket enqueues it and drains the queue once, so the customer sees the result immediately. The same runner is what npm run jobs and the desk button call. A later model can join that queue without a new screen.`;

const POST_ESCALATE = `Not every angry sentence needs a manager. A customer who is frustrated about a slow report can stay on the normal queue. A customer who says they are furious, mentions a lawyer, or threatens a chargeback should not wait behind a password reset.

The desk escalates in three cases, and only when auto-escalate is on. First, the priority is urgent. Second, the public thread contains furious, lawyer, or chargeback. Third, the SLA due time is already in the past. Solved and closed tickets are left alone. A sweep, which also runs at the end of every job batch, catches clocks that expire while a ticket sits in new, open, or pending.

Escalation writes the status and creates an in-app notification for every active person who is not a customer. It does not send email. There is no mail provider in this build. The notification links back to the ticket so the next click is the thread, not a search.

Agents still choose the words. A macro can start the reply, and an internal note can record the judgment the customer should not see. If a person sets the ticket to solved, the sweep will not pull it back. If they leave it open and the clock runs out, the next job run escalates it.

That split is the point. The router is fast and a little blunt. The person on the desk is still the one who decides what to say.`;

async function main() {
  const { PrismaClient } = await import("@prisma/client");
  const { hash } = await import("bcryptjs");
  const prisma = new PrismaClient();
  try {
    const permissionIds: Record<string, string> = {};
    for (const [key, description] of PERMISSIONS) {
      const row = await prisma.permission.upsert({
        where: { key },
        update: { description },
        create: { key, description },
      });
      permissionIds[key] = row.id;
    }
    const allPermissionIds = Object.values(permissionIds);
    const staffIds = allPermissionIds.filter((id) => {
      const key = Object.entries(permissionIds).find(([, value]) => value === id)?.[0];
      return key ? !STAFF_DENIED.has(key as never) : false;
    });

    const adminRole = await prisma.role.upsert({
      where: { name: "ADMIN" },
      update: { description: "Full control of the desk, including roles and account deletion.", system: true },
      create: { name: "ADMIN", description: "Full control of the desk, including roles and account deletion.", system: true },
    });
    const staffRole = await prisma.role.upsert({
      where: { name: "STAFF" },
      update: { description: "Works the queue, macros, and rules. Cannot edit roles or delete users.", system: true },
      create: { name: "STAFF", description: "Works the queue, macros, and rules. Cannot edit roles or delete users.", system: true },
    });
    const userRole = await prisma.role.upsert({
      where: { name: "USER" },
      update: { description: "Opens and replies on their own tickets.", system: true },
      create: { name: "USER", description: "Opens and replies on their own tickets.", system: true },
    });
    await prisma.role.update({ where: { id: adminRole.id }, data: { permissions: { set: allPermissionIds.map((id) => ({ id })) } } });
    await prisma.role.update({ where: { id: staffRole.id }, data: { permissions: { set: staffIds.map((id) => ({ id })) } } });
    await prisma.role.update({ where: { id: userRole.id }, data: { permissions: { set: [] } } });

    const adminHash = await hash("Admin12345!", 10);
    const staffHash = await hash("Staff12345!", 10);
    const userHash = await hash("User12345!", 10);

    const admin = await prisma.user.upsert({
      where: { email: "admin@supportagent.test" },
      update: { name: "Priya Raman", passwordHash: adminHash, roleId: adminRole.id, active: true },
      create: { name: "Priya Raman", email: "admin@supportagent.test", passwordHash: adminHash, roleId: adminRole.id },
    });
    const staff = await prisma.user.upsert({
      where: { email: "staff@supportagent.test" },
      update: { name: "Jonah Ellis", passwordHash: staffHash, roleId: staffRole.id, active: true },
      create: { name: "Jonah Ellis", email: "staff@supportagent.test", passwordHash: staffHash, roleId: staffRole.id },
    });
    const customer = await prisma.user.upsert({
      where: { email: "user@supportagent.test" },
      update: { name: "Maya Chen", passwordHash: userHash, roleId: userRole.id, active: true },
      create: { name: "Maya Chen", email: "user@supportagent.test", passwordHash: userHash, roleId: userRole.id },
    });
    await prisma.customerProfile.upsert({
      where: { userId: customer.id },
      update: { company: "Northline Supply", phone: "+1-312-555-0148", timezone: "America/Chicago" },
      create: { userId: customer.id, company: "Northline Supply", phone: "+1-312-555-0148", timezone: "America/Chicago" },
    });

    const settings: Record<string, string> = {
      smartRoutingEnabled: "true",
      autoEscalateEnabled: "true",
      supportEmail: "support@supportagent.test",
      productName: "Customer Support Agent",
    };
    for (const [key, value] of Object.entries(settings)) {
      await prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
    }

    const macros = [
      {
        title: "Refund acknowledgement",
        topic: "billing",
        body: "Hello {{name}},\n\nI am looking at ticket {{ticket}} about “{{subject}}”. Refund requests are reviewed against the original charge before we send funds back. I will confirm the amount and the payment method in this thread.\n\nThank you,\nSupport",
      },
      {
        title: "Outage acknowledgement",
        topic: "technical",
        body: "Hello {{name}},\n\nTicket {{ticket}} is with the on-call engineer. We have marked “{{subject}}” as an outage and will post the next fact here as soon as we have it, including whether the impact is still spreading.\n\nThank you,\nSupport",
      },
      {
        title: "Access reset",
        topic: "account",
        body: "Hello {{name}},\n\nI can help with the access problem on ticket {{ticket}}. Reply with the email on the account and whether you still have a recovery code. Do not send a password in this thread.\n\nThank you,\nSupport",
      },
      {
        title: "General follow-up",
        topic: "other",
        body: "Hello {{name}},\n\nThanks for the detail on ticket {{ticket}}. I have read “{{subject}}” and I will reply with the next step, or with the question I still need answered.\n\nThank you,\nSupport",
      },
    ];
    for (const macro of macros) {
      await prisma.macro.upsert({
        where: { title: macro.title },
        update: macro,
        create: macro,
      });
    }

    const rules = [
      { name: "Refund language", keyword: "refund", targetPriority: "high" },
      { name: "Service down", keyword: "down", targetPriority: "urgent" },
      { name: "Legal mention", keyword: "legal", targetPriority: "urgent" },
      { name: "Anger furious", keyword: "furious", targetPriority: "urgent" },
      { name: "Lawyer mention", keyword: "lawyer", targetPriority: "urgent" },
      { name: "Chargeback mention", keyword: "chargeback", targetPriority: "urgent" },
    ];
    for (const rule of rules) {
      await prisma.escalationRule.upsert({
        where: { name: rule.name },
        update: { ...rule, active: true },
        create: { ...rule, active: true },
      });
    }

    const posts = [
      {
        slug: "topic-routing-earns-the-first-reply",
        title: "Topic routing that earns the first reply",
        excerpt: "How the desk files billing, technical, and account work from the customer’s own words, then starts the SLA clock.",
        content: POST_ROUTING,
        published: true,
        publishedAt: new Date("2026-11-12T15:00:00.000Z"),
      },
      {
        slug: "when-to-escalate-before-they-ask",
        title: "Escalate before the thread turns into a dispute",
        excerpt: "Urgent priority, anger keywords, and a breached SLA are the three reasons this desk calls a person.",
        content: POST_ESCALATE,
        published: true,
        publishedAt: new Date("2026-11-20T15:00:00.000Z"),
      },
    ];
    for (const post of posts) {
      await prisma.blogPost.upsert({
        where: { slug: post.slug },
        update: post,
        create: post,
      });
    }

    const quotes = [
      {
        name: "Lena Ortiz",
        role: "Support lead",
        company: "Fieldnote Coffee",
        quote: "The macro for outages means the first public reply is calm and specific, and the escalation still reaches a person when the site is actually down.",
        sortOrder: 1,
      },
      {
        name: "Chris Adeyemi",
        role: "Operations manager",
        company: "Northline Supply",
        quote: "Refund threads no longer sit in the same pile as password resets. High priority is visible before anyone has to guess.",
        sortOrder: 2,
      },
      {
        name: "Hannah Berg",
        role: "Founder",
        company: "Kite and Co.",
        quote: "Internal notes stay off the customer thread. That one separation stopped us from pasting a private guess into a public reply.",
        sortOrder: 3,
      },
    ];
    for (const quote of quotes) {
      await prisma.testimonial.upsert({
        where: { name: quote.name },
        update: { ...quote, published: true },
        create: { ...quote, published: true },
      });
    }

    const plans = [
      {
        name: "Desk",
        priceCents: 0,
        interval: "workspace",
        description: "A single workspace on your own machine for a pilot team.",
        features: JSON.stringify(["3 seats", "Topic routing and SLA clocks", "Macro library", "SQLite on one node"]),
        highlighted: false,
        sortOrder: 1,
      },
      {
        name: "Team",
        priceCents: 3900,
        interval: "agent / month",
        description: "The shared queue most support teams actually run.",
        features: JSON.stringify(["Shared queue and assignment", "Escalation rules", "Audit log", "CSV export"]),
        highlighted: true,
        sortOrder: 2,
      },
      {
        name: "Scale",
        priceCents: 7900,
        interval: "agent / month",
        description: "The same desk, with room for a future model on the job queue.",
        features: JSON.stringify(["Feature flags", "Job queue for a later model", "Custom roles", "Media library"]),
        highlighted: false,
        sortOrder: 3,
      },
    ];
    for (const plan of plans) {
      await prisma.pricingPlan.upsert({
        where: { name: plan.name },
        update: plan,
        create: plan,
      });
    }

    const ticketCount = await prisma.ticket.count();
    if (ticketCount === 0) {
      const now = Date.now();
      const refundCreated = new Date(now - 60 * 60 * 1000);
      const downCreated = new Date(now - 3 * 60 * 60 * 1000);
      const passwordCreated = new Date(now - 5 * 60 * 60 * 1000);
      const solvedCreated = new Date(now - 2 * 24 * 60 * 60 * 1000);
      const closedCreated = new Date(now - 10 * 24 * 60 * 60 * 1000);

      const refund = await prisma.ticket.create({
        data: {
          number: 1001,
          subject: "Refund for invoice 4412",
          topic: "billing",
          priority: "high",
          status: "open",
          slaDueAt: slaDueFrom("high", refundCreated),
          customerId: customer.id,
          assigneeId: staff.id,
          createdAt: refundCreated,
          messages: {
            create: {
              body: "Please refund invoice 4412. We were billed for a seat we removed last month.",
              authorId: customer.id,
              createdAt: refundCreated,
            },
          },
        },
      });
      const down = await prisma.ticket.create({
        data: {
          number: 1002,
          subject: "Checkout API is down for EU cards",
          topic: "technical",
          priority: "urgent",
          status: "escalated",
          slaDueAt: slaDueFrom("urgent", downCreated),
          customerId: customer.id,
          assigneeId: staff.id,
          createdAt: downCreated,
          messages: {
            create: [
              {
                body: "The checkout API is down. EU card payments fail after the customer hits pay.",
                authorId: customer.id,
                createdAt: downCreated,
              },
              {
                body: "On-call has the trace. Do not promise a refund in the public reply until finance confirms the duplicate captures.",
                authorId: staff.id,
                internalNote: true,
                createdAt: new Date(downCreated.getTime() + 20 * 60 * 1000),
              },
            ],
          },
        },
      });
      await prisma.ticket.create({
        data: {
          number: 1003,
          subject: "Cannot reset my password",
          topic: "account",
          priority: "normal",
          status: "pending",
          slaDueAt: slaDueFrom("normal", passwordCreated),
          customerId: customer.id,
          assigneeId: staff.id,
          createdAt: passwordCreated,
          messages: {
            create: {
              body: "The reset email never arrives. I still have access on my phone, but the laptop login keeps failing.",
              authorId: customer.id,
              createdAt: passwordCreated,
            },
          },
        },
      });
      await prisma.ticket.create({
        data: {
          number: 1004,
          subject: "How do webhooks retry after a timeout?",
          topic: "technical",
          priority: "low",
          status: "solved",
          slaDueAt: slaDueFrom("low", solvedCreated),
          customerId: customer.id,
          assigneeId: staff.id,
          createdAt: solvedCreated,
          messages: {
            create: [
              {
                body: "If our endpoint times out, how many times do you retry the webhook?",
                authorId: customer.id,
                createdAt: solvedCreated,
              },
              {
                body: "We retry three times over fifteen minutes, then leave the delivery in the failed list for you to replay.",
                authorId: staff.id,
                createdAt: new Date(solvedCreated.getTime() + 3 * 60 * 60 * 1000),
              },
            ],
          },
        },
      });
      await prisma.ticket.create({
        data: {
          number: 1005,
          subject: "Old question about packing slips",
          topic: "other",
          priority: "normal",
          status: "closed",
          slaDueAt: slaDueFrom("normal", closedCreated),
          customerId: customer.id,
          createdAt: closedCreated,
          messages: {
            create: {
              body: "Do packing slips include the purchase order number? We sorted this with our warehouse and can close it.",
              authorId: customer.id,
              createdAt: closedCreated,
            },
          },
        },
      });

      await prisma.job.create({
        data: {
          type: "TICKET_ROUTE",
          payload: JSON.stringify({ ticketId: down.id }),
          status: "completed",
          attempts: 1,
          runAt: downCreated,
          startedAt: downCreated,
          finishedAt: new Date(downCreated.getTime() + 1000),
        },
      });
      await prisma.job.create({
        data: {
          type: "TICKET_ROUTE",
          payload: JSON.stringify({ ticketId: refund.id }),
          status: "completed",
          attempts: 1,
          runAt: refundCreated,
          startedAt: refundCreated,
          finishedAt: new Date(refundCreated.getTime() + 1000),
        },
      });
      await prisma.job.create({
        data: {
          type: "SLA_SWEEP",
          payload: "{}",
          status: "pending",
          attempts: 0,
          runAt: new Date(),
        },
      });

      await prisma.notification.createMany({
        data: [
          {
            userId: staff.id,
            title: "Ticket escalated",
            body: "Checkout API is down for EU cards needs a person (urgent priority).",
            href: `/admin/tickets/${down.id}`,
            read: false,
          },
          {
            userId: admin.id,
            title: "Ticket escalated",
            body: "Checkout API is down for EU cards needs a person (urgent priority).",
            href: `/admin/tickets/${down.id}`,
            read: false,
          },
        ],
      });

      await prisma.auditLog.createMany({
        data: [
          { actorId: customer.id, action: "ticket.create", entity: "Ticket", entityId: refund.id, meta: JSON.stringify({ subject: refund.subject }) },
          { actorId: null, action: "ticket.routed", entity: "Ticket", entityId: down.id, meta: JSON.stringify({ topic: "technical", priority: "urgent", status: "escalated" }) },
          { actorId: staff.id, action: "ticket.note", entity: "Ticket", entityId: down.id },
          { actorId: admin.id, action: "settings.update", entity: "Setting", meta: JSON.stringify({ smartRoutingEnabled: "true", autoEscalateEnabled: "true" }) },
        ],
      });

      await prisma.contactMessage.create({
        data: {
          name: "Owen Blake",
          email: "owen@kiteandco.example",
          company: "Kite and Co.",
          subject: "Team plan for six agents",
          body: "We want the Team plan for six agents. We will host it ourselves and need the queue, macros, and the audit log. Please tell us how you provision a workspace.",
        },
      });
    }

    const pendingJobs = await prisma.job.count({ where: { status: "pending" } });
    if (pendingJobs === 0) {
      await prisma.job.create({
        data: { type: "SLA_SWEEP", payload: "{}", status: "pending" },
      });
    }

    const mediaCount = await prisma.mediaAsset.count();
    if (mediaCount === 0) {
      await prisma.mediaAsset.create({
        data: {
          filename: "mark.svg",
          mimeType: "image/svg+xml",
          url: "/uploads/mark.svg",
          size: 380,
          uploadedById: admin.id,
        },
      });
    }

    console.log("Seeded Customer Support Agent.");
    console.log("admin@supportagent.test / Admin12345!");
    console.log("staff@supportagent.test / Staff12345!");
    console.log("user@supportagent.test / User12345!");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
