import { api } from "./client";

export type Subasta = {
  identificador: number;
  fecha: string;
  hora: string;
  estado: "abierta" | "carrada";
  ubicacion: string | null;
  categoria: string;
};

export type ItemCatalogo = {
  identificador: number;
  producto: number;
  descripcionCompleta: string;
  descripcionCatalogo: string | null;
  precioBase: number;
  comision: number;
  subastado: "si" | "no";
};

export type ItemDetalle = {
  identificador: number;
  producto: number;
  descripcionCompleta: string;
  descripcionCatalogo: string | null;
  precioBase: number;
  comision: number;
  subastado: "si" | "no";
  duenio_nombre: string;
  fotos: string[];
  mejor_oferta: number | null;
};

export type Asistente = {
  identificador: number;
  numeroPostor: number;
};

export type PujaCreada = {
  identificador: number;
  asistente: number;
  item: number;
  importe: number;
  ganador: "si" | "no";
};

export type MiPuja = {
  identificador: number;
  item: number;
  descripcionProducto: string;
  subasta_id: number;
  categoria_subasta: string;
  fecha_subasta: string | null;
  importe: number;
  estado: "ganando" | "superada" | "finalizada";
};

export const clienteApi = {
  subastas: (token: string) => api.get<Subasta[]>("/subastas", token),

  catalogo: (subastaId: number, token: string) =>
    api.get<ItemCatalogo[]>(`/subastas/${subastaId}/catalogo`, token),

  detalleItem: (itemId: number, token: string) =>
    api.get<ItemDetalle>(`/items/${itemId}`, token),

  inscribirme: (subastaId: number, token: string) =>
    api.postAuth<Asistente>(`/subastas/${subastaId}/inscribirme`, {}, token),

  pujar: (asistente: number, item: number, importe: number, token: string) =>
    api.postAuth<PujaCreada>("/pujos", { asistente, item, importe }, token),

  misPujas: (token: string) => api.get<MiPuja[]>("/pujos/mias", token),
};
