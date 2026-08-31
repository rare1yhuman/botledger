import { z } from "zod";

export const projectSchema = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(2, "Enter a project name.").max(100),
  description: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const taskSchema = z.object({
  id: z.uuid().optional(),
  projectId: z.uuid(),
  title: z.string().trim().min(2, "Enter a task title.").max(160),
  description: z.string().trim().max(1000).optional().or(z.literal("")),
  status: z.enum(["todo", "in_progress", "done"]),
  assigneeId: z.uuid().optional().or(z.literal("")),
  dueDate: z.iso.date().optional().or(z.literal("")),
});

export const updateSchema = z.object({
  id: z.uuid().optional(),
  projectId: z.uuid(),
  body: z.string().trim().min(2, "Write a short project update.").max(3000),
});
