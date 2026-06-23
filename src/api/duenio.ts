import { api } from "./client";

export type Categoria = "relojes" | "arte" | "joyas" | "otros";

export type MiProducto = {
  identificador: number;
  titulo: string | null;
  categoria: Categoria | null;
  descripcionCompleta: string;
  descripcionCatalogo: string | null;
  procedencia: string | null;
  valor_estimado: number | null;
  tiene_documento: boolean;
  cantidad_fotos: number;
  disponible: "si" | "no";
  fecha: string | null;
  estado: "pendiente" | "aprobado" | "rechazado";
  motivo_rechazo: string | null;
  subasta_id: number | null;
  fecha_subasta: string | null;
  sector_nombre: string | null;
  seguro_compania: string | null;
  seguro_nro_poliza: string | null;
};

export type CargarProductoBody = {
  titulo: string;
  categoria: Categoria;
  descripcionCompleta: string;
  procedencia?: string;
  valor_estimado?: number;
  fotos: string[];
  documento?: string;
};

export const duenioApi = {
  cargarProducto: (body: CargarProductoBody, token: string) =>
    api.postAuth<MiProducto>("/duenio/productos", body, token),

  misProductos: (token: string) =>
    api.get<MiProducto[]>("/duenio/mis-productos", token),
};
