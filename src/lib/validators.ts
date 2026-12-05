import { z } from "zod";
import { PRIORITIES, STATUSES, TOPICS } from "@/lib/routing-rules";

export const emailSchema = z
  .string()
  .trim()
  .min(3, "Enter an email address.")
  .max(160, "That email is too long.")
  .email("Enter a valid email address.")
  .transform((value) => value.toLowerCase());

export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Use at most 72 characters.")
  .regex(/[A-Za-z]/, "Include at least one letter.")
  .regex(/[0-9]/, "Include at least one number.");

export const nameSchema = z.string().trim().min(2, "Enter a name.").max(80, "That name is too long.");

export const ticketCreateSchema = z.object({
  subject: z.string().trim().min(5, "Subject should be at least 5 characters.").max(140, "Subject is too long."),
  topic: z.enum(TOPICS, { error: "Choose a topic." }),
  body: z.string().trim().min(10, "Describe what happened in at least 10 characters.").max(5000, "That message is too long."),
});

export const messageSchema = z.object({
  body: z.string().trim().min(1, "Write a message first.").max(5000, "That message is too long."),
});

export const contactSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  company: z.string().trim().max(80, "Company name is too long."),
  subject: z.string().trim().min(4, "Add a subject.").max(140, "Subject is too long."),
  body: z.string().trim().min(20, "Tell us a little more, at least 20 characters.").max(5000, "That message is too long."),
});

export const profileSchema = z.object({
  name: nameSchema,
  company: z.string().trim().max(80, "Company name is too long."),
  phone: z.string().trim().max(30, "Phone number is too long."),
  timezone: z.string().trim().min(1, "Choose a timezone.").max(64),
});

export const workflowSchema = z.object({
  status: z.enum(STATUSES),
  priority: z.enum(PRIORITIES),
});

export const macroSchema = z.object({
  title: z.string().trim().min(3, "Title should be at least 3 characters.").max(80),
  topic: z.enum(TOPICS),
  body: z.string().trim().min(10, "Write the reply the agent will send.").max(5000),
  active: z.boolean(),
});

export const ruleSchema = z.object({
  name: z.string().trim().min(3, "Name the rule.").max(80),
  keyword: z.string().trim().min(2, "Enter a keyword.").max(40),
  targetPriority: z.enum(PRIORITIES),
  active: z.boolean(),
});

export const roleNameSchema = z
  .string()
  .trim()
  .min(2, "Role name is too short.")
  .max(32)
  .regex(/^[A-Z][A-Z0-9_]*$/, "Use uppercase letters, numbers, and underscores. Start with a letter.");

export const postSchema = z.object({
  title: z.string().trim().min(6, "Title is too short.").max(140),
  slug: z.string().trim().max(80),
  excerpt: z.string().trim().min(20, "Excerpt should be at least 20 characters.").max(280),
  content: z.string().trim().min(40, "Write a fuller post.").max(20000),
  published: z.boolean(),
});
