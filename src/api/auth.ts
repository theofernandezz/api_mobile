import { api } from "./client";

export type Etapa1Body = {
  nombre: string;
  documento: string;
  direccion?: string;
  pais_id?: number;
  email: string;
  foto_frontal: string;
  foto_dorso: string;
};

export type PaisItem = { numero: number; nombre: string };

export type Etapa1Response = { persona_id: number; email: string; estado: string };

export type LoginBody = { email: string; password: string };
export type LoginResponse = { access_token: string; token_type: string };

export type MeResponse = {
  persona_id: number;
  nombre: string;
  documento: string;
  direccion: string | null;
  email: string;
  estado_credencial: string;
  es_cliente: boolean;
  es_duenio: boolean;
  monto_multas_pendientes: number;
};

export type ActivarValidateResponse = { email: string; persona_id: number };
export type AprobarResponse = { mensaje: string; token: string };

export const authApi = {
  etapa1: (body: Etapa1Body) =>
    api.post<Etapa1Response>("/auth/registro/etapa1", body),

  login: (body: LoginBody) =>
    api.post<LoginResponse>("/auth/login", body),

  me: (token: string) =>
    api.get<MeResponse>("/auth/me", token),

  aprobar: (email: string) =>
    api.post<AprobarResponse>("/admin/aprobar", { email }),

  validarToken: (token: string) =>
    api.get<ActivarValidateResponse>(`/auth/activar/${token}`),

  activarCuenta: (token: string, nueva_password: string) =>
    api.post<{ mensaje: string }>(`/auth/activar/${token}`, { nueva_password }),

  getPaises: () => api.get<PaisItem[]>("/paises"),
};
