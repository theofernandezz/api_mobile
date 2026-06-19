import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().min(1, "Requerido").email("Email inválido"),
  password: z.string().min(8, "Mínimo 8 caracteres"),
});

export const registerStep1Schema = z.object({
  nombre: z
    .string()
    .min(2, "Mínimo 2 caracteres")
    .max(150, "Máximo 150 caracteres")
    .regex(/^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ\s]+$/, "Solo letras y espacios"),
  documento: z
    .string()
    .min(7, "Mínimo 7 dígitos")
    .max(8, "Máximo 8 dígitos")
    .regex(/^\d+$/, "Solo números"),
  direccion: z.string().max(250, "Máximo 250 caracteres").optional(),
  pais_id: z.number().optional(),
  email: z.string().min(1, "Requerido").email("Email inválido"),
});

export const activarSchema = z
  .object({
    nueva_password: z.string().min(8, "Mínimo 8 caracteres"),
    confirmar_password: z.string().min(1, "Requerido"),
  })
  .refine((d) => d.nueva_password === d.confirmar_password, {
    message: "Las contraseñas no coinciden",
    path: ["confirmar_password"],
  });

export type LoginFormData = z.infer<typeof loginSchema>;
export type RegisterStep1FormData = z.infer<typeof registerStep1Schema>;
export type ActivarFormData = z.infer<typeof activarSchema>;
