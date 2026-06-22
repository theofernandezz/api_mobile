import { api } from "./client";

export type MiProducto = {
  identificador: number;
  descripcionCompleta: string;
  descripcionCatalogo: string | null;
  disponible: "si" | "no";
  fecha: string | null;
};

export type CargarProductoBody = { descripcionCompleta: string };

export const duenioApi = {
  cargarProducto: (body: CargarProductoBody, token: string) =>
    api.postAuth<MiProducto>("/duenio/productos", body, token),

  misProductos: (token: string) =>
    api.get<MiProducto[]>("/duenio/mis-productos", token),
};
