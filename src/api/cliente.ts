import { api } from "./client";

export type Moneda = "ARS" | "USD";

export type Subasta = {
  identificador: number;
  fecha: string;
  hora: string;
  estado: "abierta" | "carrada";
  ubicacion: string | null;
  categoria: string;
  moneda: Moneda;
};

export type ItemCatalogo = {
  identificador: number;
  producto: number;
  descripcionCompleta: string;
  descripcionCatalogo: string | null;
  precioBase: number;
  comision: number;
  subastado: "si" | "no";
  segundos_restantes: number | null;
  moneda: Moneda;
  subasta_id: number;
  categoria_subasta: string | null;
  fecha_subasta: string | null;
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
  segundos_restantes: number | null;
  moneda: Moneda;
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
  estado: "ganando" | "superada" | "finalizada" | "ganada";
  comision: number | null;
  costo_envio: number | null;
  total_a_pagar: number | null;
  direccion_envio: string | null;
};

export const clienteApi = {
  subastas: (token: string) => api.get<Subasta[]>("/subastas", token),

  catalogo: (subastaId: number, token: string) =>
    api.get<ItemCatalogo[]>(`/subastas/${subastaId}/catalogo`, token),

  catalogoGeneral: (token: string) => api.get<ItemCatalogo[]>("/catalogo", token),

  detalleItem: (itemId: number, token: string) =>
    api.get<ItemDetalle>(`/items/${itemId}`, token),

  inscribirme: (subastaId: number, token: string) =>
    api.postAuth<Asistente>(`/subastas/${subastaId}/inscribirme`, {}, token),

  pujar: (asistente: number, item: number, importe: number, token: string) =>
    api.postAuth<PujaCreada>("/pujos", { asistente, item, importe }, token),

  misPujas: (token: string) => api.get<MiPuja[]>("/pujos/mias", token),
};
