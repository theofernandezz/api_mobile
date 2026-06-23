import { z } from "zod";

export const CATEGORIAS = ["relojes", "arte", "joyas", "otros"] as const;

export const categoriaSchema = z.object({
  categoria: z.enum(CATEGORIAS, { message: "Elegí una categoría" }),
});

export type CategoriaFormData = z.infer<typeof categoriaSchema>;

export const datosPiezaSchema = z.object({
  titulo: z.string().min(1, "Requerido").max(150, "Máximo 150 caracteres"),
  descripcionCompleta: z
    .string()
    .min(10, "Mínimo 10 caracteres")
    .max(300, "Máximo 300 caracteres"),
  procedencia: z.string().max(1000, "Máximo 1000 caracteres").optional(),
  valorEstimado: z
    .string()
    .optional()
    .refine((v) => !v || (!isNaN(Number(v)) && Number(v) > 0), "Valor inválido"),
});

export type DatosPiezaFormData = z.infer<typeof datosPiezaSchema>;
