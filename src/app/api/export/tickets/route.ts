import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { csvRow } from "@/lib/csv";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { isStatus, isTopic } from "@/lib/routing-rules";
import type { Prisma } from "@prisma/client";

export async function GET(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") {
    return new NextResponse("Forbidden", { status: 403 });
  }
  const user = await getCurrentUser();
  if (!user || !hasPermission(user, "export.csv")) {
    return new NextResponse("Unauthorized", { status: 401 });
  }
  const url = new URL(request.url);
  const where: Prisma.TicketWhereInput = {};
  const status = url.searchParams.get("status") ?? "";
  const topic = url.searchParams.get("topic") ?? "";
  if (status && isStatus(status)) where.status = status;
  if (topic && isTopic(topic)) where.topic = topic;
  const tickets = await prisma.ticket.findMany({
    where,
    orderBy: { number: "asc" },
    include: {
      customer: { select: { name: true, email: true } },
      assignee: { select: { email: true } },
    },
  });
  const lines = [
    csvRow([
      "number",
      "subject",
      "topic",
      "priority",
      "status",
      "customer_name",
      "customer_email",
      "assignee_email",
      "sla_due_at",
      "created_at",
      "updated_at",
    ]),
    ...tickets.map((ticket) =>
      csvRow([
        ticket.number,
        ticket.subject,
        ticket.topic,
        ticket.priority,
        ticket.status,
        ticket.customer.name,
        ticket.customer.email,
        ticket.assignee?.email ?? "",
        ticket.slaDueAt.toISOString(),
        ticket.createdAt.toISOString(),
        ticket.updatedAt.toISOString(),
      ]),
    ),
  ];
  return new NextResponse(`\uFEFF${lines.join("\r\n")}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": "attachment; filename=\"tickets.csv\"",
      "Cache-Control": "no-store",
    },
  });
}
