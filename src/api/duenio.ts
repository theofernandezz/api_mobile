import { api } from "./client";

export type MiProducto = {
  identificador: number;
  descripcionCompleta: string;
  descripcionCatalogo: string | null;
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

export type CargarProductoBody = { descripcionCompleta: string };

export const duenioApi = {
  cargarProducto: (body: CargarProductoBody, token: string) =>
    api.postAuth<MiProducto>("/duenio/productos", body, token),

  misProductos: (token: string) =>
    api.get<MiProducto[]>("/duenio/mis-productos", token),
};
