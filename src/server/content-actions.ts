"use server";

import { revalidatePath } from "next/cache";
import { audit } from "@/lib/audit";
import type { ActionState } from "@/lib/action-state";
import { actorWith, getCurrentUser } from "@/lib/auth";
import { dbError } from "@/lib/db-error";
import { checked, field, firstIssue } from "@/lib/form";
import { slugify } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { contactSchema, postSchema } from "@/lib/validators";

function refreshContent() {
  revalidatePath("/");
  revalidatePath("/blog");
  revalidatePath("/pricing");
  revalidatePath("/admin/blog");
  revalidatePath("/admin/messages");
  revalidatePath("/admin/site");
  revalidatePath("/admin/media");
}

export async function contactAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (field(formData, "company_website")) {
    return { ok: "Message received. We will reply from the support address." };
  }
  const parsed = contactSchema.safeParse({
    name: field(formData, "name"),
    email: field(formData, "email"),
    company: field(formData, "company"),
    subject: field(formData, "subject"),
    body: field(formData, "body"),
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const since = new Date(Date.now() - 60 * 60 * 1000);
  const recent = await prisma.contactMessage.count({
    where: { email: parsed.data.email, createdAt: { gte: since } },
  });
  if (recent >= 5) return { error: "That email has sent several notes this hour. Try again later." };
  const message = await prisma.contactMessage.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email,
      company: parsed.data.company || null,
      subject: parsed.data.subject,
      body: parsed.data.body,
    },
  });
  const actor = await getCurrentUser();
  await audit({
    actorId: actor?.id ?? null,
    action: "contact.create",
    entity: "ContactMessage",
    entityId: message.id,
  });
  refreshContent();
  return { ok: "Message received. We will reply from the support address." };
}

export async function savePostAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("blog.manage");
  if (!gate.user) return { error: gate.error };
  const parsed = postSchema.safeParse({
    title: field(formData, "title"),
    slug: field(formData, "slug"),
    excerpt: field(formData, "excerpt"),
    content: field(formData, "content"),
    published: checked(formData, "published"),
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const slug = slugify(parsed.data.slug || parsed.data.title);
  if (!slug) return { error: "Enter a slug made of letters and numbers." };
  const id = field(formData, "id");
  const existing = id ? await prisma.blogPost.findUnique({ where: { id } }) : null;
  if (id && !existing) return { error: "Post not found." };
  const publishedAt = parsed.data.published ? existing?.publishedAt ?? new Date() : existing?.publishedAt ?? null;
  try {
    if (existing) {
      await prisma.blogPost.update({
        where: { id: existing.id },
        data: { ...parsed.data, slug, publishedAt },
      });
    } else {
      await prisma.blogPost.create({
        data: { ...parsed.data, slug, publishedAt },
      });
    }
  } catch (error) {
    return { error: dbError(error, "Could not save that post.") };
  }
  await audit({
    actorId: gate.user.id,
    action: existing ? "blog.update" : "blog.create",
    entity: "BlogPost",
    entityId: id || null,
    meta: { slug },
  });
  refreshContent();
  revalidatePath(`/blog/${slug}`);
  return { ok: existing ? "Post updated." : "Post created." };
}

export async function deletePostAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("blog.manage");
  if (!gate.user) return { error: gate.error };
  const id = field(formData, "id");
  const post = await prisma.blogPost.findUnique({ where: { id } });
  if (!post) return { error: "Post not found." };
  await prisma.blogPost.delete({ where: { id } });
  await audit({ actorId: gate.user.id, action: "blog.delete", entity: "BlogPost", entityId: id, meta: { slug: post.slug } });
  refreshContent();
  return { ok: "Post deleted." };
}

export async function deleteContactAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("messages.read");
  if (!gate.user) return { error: gate.error };
  const id = field(formData, "id");
  await prisma.contactMessage.delete({ where: { id } });
  await audit({ actorId: gate.user.id, action: "contact.delete", entity: "ContactMessage", entityId: id });
  refreshContent();
  return { ok: "Message removed." };
}

export async function savePlanAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("settings.manage");
  if (!gate.user) return { error: gate.error };
  const name = field(formData, "name").trim();
  const description = field(formData, "description").trim();
  const interval = field(formData, "interval").trim() || "month";
  const features = field(formData, "features")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const price = Number(field(formData, "price"));
  const sortOrder = Number(field(formData, "sortOrder") || "0");
  if (name.length < 2) return { error: "Name the plan." };
  if (description.length < 8) return { error: "Describe the plan." };
  if (!Number.isFinite(price) || price < 0) return { error: "Enter a price in dollars." };
  if (!features.length) return { error: "Add at least one feature, one per line." };
  const data = {
    name,
    description,
    interval,
    priceCents: Math.round(price * 100),
    features: JSON.stringify(features),
    highlighted: checked(formData, "highlighted"),
    sortOrder: Number.isFinite(sortOrder) ? sortOrder : 0,
  };
  const id = field(formData, "id");
  try {
    if (id) await prisma.pricingPlan.update({ where: { id }, data });
    else await prisma.pricingPlan.create({ data });
  } catch (error) {
    return { error: dbError(error, "Could not save that plan.") };
  }
  await audit({ actorId: gate.user.id, action: "pricing.update", entity: "PricingPlan", entityId: id || null, meta: { name } });
  refreshContent();
  return { ok: id ? "Plan updated." : "Plan created." };
}

export async function deletePlanAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("settings.manage");
  if (!gate.user) return { error: gate.error };
  const id = field(formData, "id");
  await prisma.pricingPlan.delete({ where: { id } });
  await audit({ actorId: gate.user.id, action: "pricing.update", entity: "PricingPlan", entityId: id, meta: { deleted: true } });
  refreshContent();
  return { ok: "Plan removed." };
}

export async function saveTestimonialAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("settings.manage");
  if (!gate.user) return { error: gate.error };
  const name = field(formData, "name").trim();
  const role = field(formData, "role").trim();
  const company = field(formData, "company").trim();
  const quote = field(formData, "quote").trim();
  const sortOrder = Number(field(formData, "sortOrder") || "0");
  if (name.length < 2 || role.length < 2 || company.length < 2) return { error: "Name, role, and company are required." };
  if (quote.length < 20) return { error: "Quote should be at least 20 characters." };
  const data = {
    name,
    role,
    company,
    quote,
    published: checked(formData, "published"),
    sortOrder: Number.isFinite(sortOrder) ? sortOrder : 0,
  };
  const id = field(formData, "id");
  try {
    if (id) await prisma.testimonial.update({ where: { id }, data });
    else await prisma.testimonial.create({ data });
  } catch (error) {
    return { error: dbError(error, "Could not save that quote.") };
  }
  await audit({ actorId: gate.user.id, action: "testimonial.update", entity: "Testimonial", entityId: id || null, meta: { name } });
  refreshContent();
  return { ok: id ? "Quote updated." : "Quote added." };
}

export async function deleteTestimonialAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("settings.manage");
  if (!gate.user) return { error: gate.error };
  const id = field(formData, "id");
  await prisma.testimonial.delete({ where: { id } });
  await audit({ actorId: gate.user.id, action: "testimonial.update", entity: "Testimonial", entityId: id, meta: { deleted: true } });
  refreshContent();
  return { ok: "Quote removed." };
}
