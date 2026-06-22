import { z } from "zod";

export const cargarProductoSchema = z.object({
  descripcionCompleta: z
    .string()
    .min(10, "Mínimo 10 caracteres")
    .max(300, "Máximo 300 caracteres"),
});

export type CargarProductoFormData = z.infer<typeof cargarProductoSchema>;

const CATEGORIAS = ["comun", "especial", "plata", "oro", "platino"] as const;

export const crearSubastaSchema = z.object({
  fecha: z
    .string()
    .min(1, "Requerida")
    .refine((v) => {
      const d = new Date(v);
      const minima = new Date();
      minima.setDate(minima.getDate() + 10);
      return d > minima;
    }, "Mínimo 10 días de anticipación"),
  hora: z
    .string()
    .regex(/^\d{2}:\d{2}$/, "Formato HH:MM"),
  categoria: z.enum(CATEGORIAS, { message: "Categoría inválida" }),
  ubicacion: z.string().max(350, "Máximo 350 caracteres").optional(),
});

export type CrearSubastaFormData = z.infer<typeof crearSubastaSchema>;
export { CATEGORIAS };
