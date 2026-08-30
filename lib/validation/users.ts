import { z } from "zod";
import { passwordSchema } from "@/lib/validation/auth";

export const memberSchema = z.object({
  displayName: z.string().trim().min(2, "Enter the member’s name.").max(100),
  email: z.email("Enter a valid email address."),
  role: z.enum(["admin", "member"]),
  temporaryPassword: passwordSchema,
});
