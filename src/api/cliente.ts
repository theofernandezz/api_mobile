import { api } from "./client";

export type Subasta = {
  id: number;
  titulo: string;
  fecha: string;
  estado: string;
};

export type ItemCatalogo = {
  id: number;
  descripcion: string;
  precioBase: number;
  fotos?: string[];
};

export type MejorOferta = {
  monto: number | null;
};

export type MiPuja = {
  id: number;
  itemDescripcion: string;
  suastaTitulo: string;
  monto: number;
  estado: "ganando" | "superada" | "finalizada";
  fecha: string;
};

export const clienteApi = {
  subastas: (token: string) =>
    api.get<Subasta[]>("/cliente/subastas", token),

  catalogo: (subastaId: number, token: string) =>
    api.get<ItemCatalogo[]>(`/cliente/subastas/${subastaId}/items`, token),

  mejorOferta: (itemId: number, token: string) =>
    api.get<MejorOferta>(`/cliente/items/${itemId}/mejor-oferta`, token),

  pujar: (itemId: number, monto: number, token: string) =>
    api.postAuth<{ ok: boolean }>(`/cliente/items/${itemId}/pujar`, { monto }, token),

  misPujas: (token: string) =>
    api.get<MiPuja[]>("/cliente/mis-pujas", token),
};
