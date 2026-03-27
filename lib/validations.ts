import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(1, "Password requerido"),
});

export const registerSchema = z.object({
  name: z.string().min(2, "Nombre muy corto").max(100),
  email: z.string().email("Email inválido"),
  password: z
    .string()
    .min(8, "Mínimo 8 caracteres")
    .regex(/[A-Z]/, "Debe tener al menos una mayúscula")
    .regex(/[0-9]/, "Debe tener al menos un número"),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Las contraseñas no coinciden",
  path: ["confirmPassword"],
});

export const clientSchema = z.object({
  name: z.string().min(1, "Nombre requerido").max(200),
  email: z.string().email("Email inválido").optional().or(z.literal("")),
  phone: z.string().max(50).optional().or(z.literal("")),
  company: z.string().max(200).optional().or(z.literal("")),
  notes: z.string().max(1000).optional().or(z.literal("")),
});

export const stageSchema = z.object({
  name: z.string().min(1, "Nombre de etapa requerido").max(200),
  order: z.number().int().min(0),
});

export const projectSchema = z.object({
  name: z.string().min(1, "Nombre requerido").max(200),
  clientId: z.string().min(1, "Cliente requerido"),
  assignedToId: z.string().optional().or(z.literal("")),
  budget: z.coerce.number().min(0, "Presupuesto inválido"),
  deadline: z.string().optional().or(z.literal("")),
  status: z.enum(["ACTIVE", "COMPLETED", "ON_HOLD", "CANCELLED"]).default("ACTIVE"),
  notes: z.string().max(2000).optional().or(z.literal("")),
  stages: z.array(z.object({ name: z.string().min(1), order: z.number() })).optional(),
});

export const paymentSchema = z.object({
  amount: z.coerce.number().positive("El monto debe ser mayor a 0"),
  date: z.string().min(1, "Fecha requerida"),
  method: z.string().max(100).optional().or(z.literal("")),
  reference: z.string().max(200).optional().or(z.literal("")),
  notes: z.string().max(1000).optional().or(z.literal("")),
});

export const taskSchema = z.object({
  title: z.string().min(1, "Título requerido").max(300),
  recurrence: z.enum(["ONCE", "WEEKLY", "MONTHLY"]).default("ONCE"),
  recurrenceDay: z.coerce.number().int().min(0).max(31).optional().nullable(),
  projectId: z.string().optional().or(z.literal("")),
  assignedToId: z.string().optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ClientInput = z.infer<typeof clientSchema>;
export type ProjectInput = z.infer<typeof projectSchema>;
export type PaymentInput = z.infer<typeof paymentSchema>;
export type TaskInput = z.infer<typeof taskSchema>;
