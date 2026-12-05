# Customer Support Agent

A support desk for customers, agents, and administrators. Customers open tickets and reply in a thread. The system suggests a macro, routes by topic, and escalates to a person when priority is urgent, anger keywords show up, or the SLA clock runs out. Routing runs through a `Job` table so a future language model can use the same queue. No paid APIs. No Redis.

Website: https://imrandev.bd

## Features

- **Keyword priority.** When smart routing is on, these words raise priority even if a saved rule is turned off:
- **Anger and SLA.** Auto-escalate fires when priority is urgent, the SLA due time is in the past, or the thread contains .
- **Macros.** Each macro belongs to a topic. On an agent ticket, the desk suggests the active macro for that topic. Applying it inserts a public message. Placeholders }"}, }"}, and }"} are filled in first.
- **Permissions.** Roles and permissions are rows in the database. Staff can work the queue, macros, and rules. Staff cannot edit roles or delete users. Customers only see their own public thread.
- **Job queue.** Jobs live in SQLite. `npm run jobs` drains pending work, and the admin jobs page runs the same function. There is no Redis. A future model reply would be another handler in that runner.
- **Audit and export.** Sign-ins, routing decisions, status changes, and settings edits land in the audit log. The queue can be downloaded as CSV. Notifications stay inside the app.
- **Refund acknowledgement.** Hello {{name}},\n\nI am looking at ticket {{ticket}} about “{{subject}}”. Refund requests are reviewed against the original charge before we send funds back. I will confirm the amount and the payment method in this thread.\n\nThank you,\nSupport
- **Outage acknowledgement.** Hello {{name}},\n\nTicket {{ticket}} is with the on-call engineer. We have marked “{{subject}}” as an outage and will post the next fact here as soon as we have it, including whether the impact is still spreading.\n\nThank you,\nSupport
- **Access reset.** Hello {{name}},\n\nI can help with the access problem on ticket {{ticket}}. Reply with the email on the account and whether you still have a recovery code. Do not send a password in this thread.\n\nThank you,\nSupport
- **General follow-up.** Hello {{name}},\n\nThanks for the detail on ticket {{ticket}}. I have read “{{subject}}” and I will reply with the next step, or with the question I still need answered.\n\nThank you,\nSupport
- **Ticket escalated.** Checkout API is down for EU cards needs a person (urgent priority).

## Stack

Next.js 15 App Router, TypeScript, Tailwind CSS, ESLint, Prisma with SQLite, bcryptjs password hashes, and jose JWTs stored in an httpOnly cookie. Roles and permissions live in the database. Middleware protects `/app` and `/admin`.

## Setup

```bash
cd apps/customer-support-agent
npm install
npx prisma generate
npx prisma db push
npm run db:seed
npm run build
npm start
```

`npm run db:setup` runs generate, `db push`, and seed together.

Development server:

```bash
npm run dev
```

The app expects [http://localhost:3000](http://localhost:3000). Set `NEXT_PUBLIC_APP_URL` if you serve it somewhere else. Cookies are marked `Secure` only when that URL starts with `https://`.

## Environment

Copy `.env.example` to `.env`.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | SQLite file, default `file:./dev.db` (stored under `prisma/`) |
| `JWT_SECRET` | HMAC secret for session tokens. At least 32 characters. Change it before any real deployment. |
| `NEXT_PUBLIC_APP_URL` | Public origin used for metadata, sitemap, and the secure-cookie decision |

## Seeded logins

| Role | Email | Password |
| --- | --- | --- |
| ADMIN | admin@supportagent.test | Admin12345! |
| STAFF | staff@supportagent.test | Staff12345! |
| USER | user@supportagent.test | User12345! |

Re-running the seed keeps those passwords and refreshes roles, macros, rules, posts, plans, and quotes. Sample tickets are inserted only when the ticket table is empty. Delete `prisma/dev.db` and run `npm run db:setup` for a clean database.

## Roles

Permissions are rows attached to roles. The three system roles cannot be renamed or deleted.

- **ADMIN** always keeps every permission, including `roles.manage` and `users.delete`.
- **STAFF** can run the queue, macros, escalation rules, users (except delete), audit, jobs, settings, blog, notifications, export, and media. Staff cannot edit roles or delete users, and cannot grant the ADMIN role.
- **USER** is a customer. They open and reply on their own tickets and never see internal notes. Desk permissions are cleared if someone saves the USER role.

A password change, role change, email change, or deactivation bumps `sessionVersion`. The old JWT stops working and the next request signs the person out.

## Routing and escalation

On create, the app stores a ticket at normal priority and status `new`, writes the first message, and enqueues `TICKET_ROUTE`. It then drains the queue so the customer sees the routed ticket without a separate command.

When `smartRoutingEnabled` is true:

- Topic is detected from the public thread (billing, technical, account, or the customer’s choice when nothing matches).
- Built-in keywords still apply if saved rules are off: `refund` → high and billing, `down` → urgent and technical, `legal` → urgent.
- Active escalation rules raise priority when their keyword matches. Priority only goes up.
- Matching allows a simple suffix (`refunded`, `lawyers`, `furiously`).

SLA due time is measured from ticket creation:

| Priority | Hours |
| --- | --- |
| urgent | 1 |
| high | 4 |
| normal | 24 |
| low | 72 |

When `autoEscalateEnabled` is true, status becomes `escalated` and every active desk user gets an in-app notification if priority is urgent, the thread contains `furious`, `lawyer`, or `chargeback`, or the SLA is already past. Solved and closed tickets are left alone. A customer reply enqueues routing again. Internal notes do not.

`npm run jobs` and the button on `/admin/jobs` process pending jobs, then sweep open tickets whose SLA has passed.

Macros are suggested to staff from the ticket topic. Applying one inserts a public message. Bodies may use `{{name}}`, `{{subject}}`, and `{{ticket}}`.

## Job queue

Jobs are rows: `pending`, `running`, `completed`, or `failed`. A stalled `running` job returns to `pending` after 10 minutes. A job fails permanently after 3 attempts.

Handled types:

- `TICKET_ROUTE` with payload `{ "ticketId": "..." }`
- `SLA_SWEEP` (the processor also sweeps once after the batch)

Add a future model reply as another `type` in `src/lib/jobs.ts` (`handleJob`). Do not call a paid API from this repository unless you add that dependency yourself. Nothing in the current runner calls a model.

## Routes

Public: `/`, `/about`, `/features`, `/pricing`, `/blog`, `/blog/[slug]`, `/contact`, `/login`, `/register`, `/privacy`, `/terms`, plus `sitemap.xml` and `robots.txt`.

Customer: `/app`, `/app/tickets`, `/app/tickets/new`, `/app/tickets/[id]`, `/app/notifications`, `/app/settings`.

Desk: `/admin`, `/admin/queue`, `/admin/tickets/[id]`, `/admin/macros`, `/admin/rules`, `/admin/users`, `/admin/roles`, `/admin/audit`, `/admin/jobs`, `/admin/settings`, `/admin/blog`, `/admin/blog/new`, `/admin/blog/[id]`, `/admin/messages`, `/admin/media`, `/admin/site`, `/admin/notifications`, `/admin/export`.

HTTP: `POST /api/media`, `GET /api/export/tickets`, `GET|POST /api/auth/logout`.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Next.js dev server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run jobs` | Process pending jobs and sweep breached SLAs |
| `npm run db:seed` | Seed roles, users, content, and sample tickets |
| `npm run db:setup` | Generate client, push schema, seed |

## Models

`User`, `Role`, `Permission`, `CustomerProfile`, `Ticket`, `TicketMessage`, `Macro`, `EscalationRule`, `Notification`, `AuditLog`, `MediaAsset`, `Setting`, `BlogPost`, `ContactMessage`, `Testimonial`, `PricingPlan`, `Job`.

## Honest gaps

- Notifications are in-app only. There is no email or SMS.
- Customers cannot reset a forgotten password by email. They can change it from settings if they know the current password. An administrator can set a new one.
- Pricing is informational. There is no card checkout.
- No language model is called. The queue is the extension point.
- SQLite is a single-node database. The job claim is a compare-and-set on the row, not a multi-server lock.
- Contact spam protection is a honeypot plus five messages per email per hour, not a CAPTCHA vendor.
- Theme choice stays in the browser (`localStorage`). The session cookie is the only auth cookie.
- Uploads accept PNG, JPEG, WebP, GIF, and PDF up to 2 MB. SVG upload is rejected. The seeded mark is a static SVG we ship.

## Contact

Imran Ahmed
Email: me@imrandev.bd
GitHub: https://github.com/imranbru99
