import { z } from "zod";

export const cargarProductoSchema = z.object({
  descripcionCompleta: z
    .string()
    .min(10, "Mínimo 10 caracteres")
    .max(300, "Máximo 300 caracteres"),
});

export type CargarProductoFormData = z.infer<typeof cargarProductoSchema>;
