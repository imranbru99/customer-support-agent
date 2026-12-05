import type { Job } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { routeTicket, sweepSlas } from "@/lib/routing";

export async function enqueueJob(type: string, payload: unknown, runAt = new Date()) {
  return prisma.job.create({
    data: {
      type,
      payload: JSON.stringify(payload ?? {}),
      status: "pending",
      runAt,
    },
  });
}

async function recoverStalled() {
  const cutoff = new Date(Date.now() - 10 * 60 * 1000);
  await prisma.job.updateMany({
    where: { status: "running", startedAt: { lt: cutoff } },
    data: { status: "pending", lastError: "Recovered after a stalled run." },
  });
}

async function handleJob(job: Job) {
  if (job.type === "TICKET_ROUTE") {
    const payload = JSON.parse(job.payload) as { ticketId?: string };
    if (!payload.ticketId) throw new Error("TICKET_ROUTE payload is missing ticketId.");
    await routeTicket(payload.ticketId);
    return;
  }
  if (job.type === "SLA_SWEEP") return;
  throw new Error(`Unknown job type ${job.type}.`);
}

export async function processPendingJobs() {
  await recoverStalled();
  const jobs = await prisma.job.findMany({
    where: { status: "pending", runAt: { lte: new Date() } },
    orderBy: { createdAt: "asc" },
    take: 50,
  });
  let processed = 0;
  let failed = 0;
  for (const job of jobs) {
    const claimed = await prisma.job.updateMany({
      where: { id: job.id, status: "pending" },
      data: {
        status: "running",
        startedAt: new Date(),
        attempts: { increment: 1 },
      },
    });
    if (claimed.count === 0) continue;
    try {
      await handleJob(job);
      await prisma.job.update({
        where: { id: job.id },
        data: { status: "completed", finishedAt: new Date(), lastError: null },
      });
      processed += 1;
    } catch (error) {
      const current = await prisma.job.findUnique({ where: { id: job.id } });
      const attempts = current?.attempts ?? 1;
      const giveUp = attempts >= 3;
      const message = error instanceof Error ? error.message : "Job failed.";
      await prisma.job.update({
        where: { id: job.id },
        data: {
          status: giveUp ? "failed" : "pending",
          lastError: message.slice(0, 500),
          finishedAt: giveUp ? new Date() : null,
        },
      });
      failed += 1;
    }
  }
  const escalated = await sweepSlas();
  return { processed, failed, escalated };
}
