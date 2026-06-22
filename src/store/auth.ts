import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { create } from "zustand";

const TOKEN_KEY = "auth_token";

// SecureStore no existe en web — fallback a localStorage
const storage = {
  get: (key: string) =>
    Platform.OS === "web"
      ? Promise.resolve(localStorage.getItem(key))
      : SecureStore.getItemAsync(key),
  set: (key: string, value: string) =>
    Platform.OS === "web"
      ? Promise.resolve(localStorage.setItem(key, value))
      : SecureStore.setItemAsync(key, value),
  del: (key: string) =>
    Platform.OS === "web"
      ? Promise.resolve(localStorage.removeItem(key))
      : SecureStore.deleteItemAsync(key),
};

type DniPhotos = { frontal: string | null; dorso: string | null };

type AuthStore = {
  token: string | null;
  pendingEmail: string | null;
  dniPhotos: DniPhotos;
  isLoading: boolean;
  rol: "cliente" | "duenio";
  loadToken: () => Promise<void>;
  setToken: (token: string) => Promise<void>;
  setPendingEmail: (email: string) => void;
  setDniPhoto: (side: "frontal" | "dorso", base64: string) => void;
  clearDniPhotos: () => void;
  setRol: (rol: "cliente" | "duenio") => void;
  logout: () => Promise<void>;
};

export const useAuthStore = create<AuthStore>((set) => ({
  token: null,
  pendingEmail: null,
  dniPhotos: { frontal: null, dorso: null },
  isLoading: true,
  rol: "cliente",

  loadToken: async () => {
    const token = await storage.get(TOKEN_KEY);
    set({ token, isLoading: false });
  },

  setToken: async (token) => {
    await storage.set(TOKEN_KEY, token);
    set({ token });
  },

  setPendingEmail: (pendingEmail) => set({ pendingEmail }),

  setDniPhoto: (side, base64) =>
    set((state) => ({
      dniPhotos: { ...state.dniPhotos, [side]: base64 },
    })),

  clearDniPhotos: () => set({ dniPhotos: { frontal: null, dorso: null } }),

  setRol: (rol) => set({ rol }),

  logout: async () => {
    await storage.del(TOKEN_KEY);
    set({ token: null });
  },
}));
