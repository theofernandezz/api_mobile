import { clienteApi } from "@/src/api/cliente";
import { ApiError } from "@/src/api/client";
import { useAuthStore } from "@/src/store/auth";
import { Ionicons } from "@expo/vector-icons";
import { useMutation } from "@tanstack/react-query";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const POLLING_INTERVAL_MS = 5000;

export default function DetalleItemScreen() {
  const token = useAuthStore((s) => s.token);
  const insets = useSafeAreaInsets();
  const { itemId, descripcion } = useLocalSearchParams<{
    itemId: string;
    descripcion: string;
  }>();

  const [mejorOferta, setMejorOferta] = useState<number | null>(null);
  const [monto, setMonto] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitOk, setSubmitOk] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchMejorOferta = async () => {
    if (!token || !itemId) return;
    try {
      const data = await clienteApi.mejorOferta(Number(itemId), token);
      setMejorOferta(data.monto);
    } catch {
      // silently ignore polling errors
    }
  };

  useEffect(() => {
    fetchMejorOferta();
    intervalRef.current = setInterval(fetchMejorOferta, POLLING_INTERVAL_MS);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [itemId, token]);

  const mutation = useMutation({
    mutationFn: () => clienteApi.pujar(Number(itemId), Number(monto), token!),
    onSuccess: () => {
      setSubmitOk(true);
      setSubmitError(null);
      setMonto("");
      fetchMejorOferta();
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        setSubmitError(err.message);
      } else {
        setSubmitError("No se pudo registrar la puja. Intentá de nuevo.");
      }
    },
  });

  const montoNum = Number(monto);
  const montoValido =
    !isNaN(montoNum) &&
    montoNum > 0 &&
    (mejorOferta === null || montoNum > mejorOferta);

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: "#f5f7ff" }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ flexGrow: 1 }}
          showsVerticalScrollIndicator={false}
        >
          <View style={{ paddingTop: insets.top + 20, paddingHorizontal: 24 }}>
            <Pressable
              onPress={() => router.back()}
              style={{ alignSelf: "flex-start", marginBottom: 20, padding: 4 }}
            >
              <Ionicons name="arrow-back-outline" size={22} color="#64748b" />
            </Pressable>

            {/* Fotos placeholder */}
            <View
              style={{
                backgroundColor: "#e2e8f0",
                borderRadius: 16,
                height: 200,
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 24,
              }}
            >
              <Ionicons name="image-outline" size={48} color="#94a3b8" />
              <Text style={{ color: "#94a3b8", fontSize: 13, marginTop: 8 }}>
                Sin fotos disponibles
              </Text>
            </View>

            {/* Descripción */}
            <Text
              style={{
                color: "#0f172a",
                fontSize: 20,
                fontWeight: "700",
                marginBottom: 20,
                lineHeight: 28,
              }}
            >
              {descripcion}
            </Text>

            {/* Mejor oferta */}
            <View
              style={{
                backgroundColor: "#ffffff",
                borderRadius: 14,
                padding: 16,
                marginBottom: 24,
                shadowColor: "#0f172a",
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.05,
                shadowRadius: 8,
                elevation: 2,
              }}
            >
              <Text style={{ color: "#64748b", fontSize: 12, fontWeight: "600", marginBottom: 4 }}>
                MEJOR OFERTA ACTUAL
              </Text>
              {mejorOferta === null ? (
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <ActivityIndicator size="small" color="#1e3a8a" />
                  <Text style={{ color: "#94a3b8", fontSize: 14 }}>Cargando…</Text>
                </View>
              ) : mejorOferta === 0 || mejorOferta === null ? (
                <Text style={{ color: "#94a3b8", fontSize: 16, fontWeight: "600" }}>
                  Sin ofertas todavía
                </Text>
              ) : (
                <Text style={{ color: "#1e3a8a", fontSize: 26, fontWeight: "800" }}>
                  ${mejorOferta.toLocaleString("es-AR")}
                </Text>
              )}
              <Text style={{ color: "#cbd5e1", fontSize: 11, marginTop: 6 }}>
                Se actualiza cada {POLLING_INTERVAL_MS / 1000}s
              </Text>
            </View>

            {/* Input puja */}
            <Text style={{ color: "#0f172a", fontSize: 15, fontWeight: "700", marginBottom: 10 }}>
              Tu oferta
            </Text>
            <View
              style={{
                backgroundColor: "#ffffff",
                borderRadius: 14,
                borderWidth: 1.5,
                borderColor: "#e2e8f0",
                flexDirection: "row",
                alignItems: "center",
                paddingHorizontal: 14,
                marginBottom: 12,
              }}
            >
              <Text style={{ color: "#64748b", fontSize: 18, fontWeight: "700", marginRight: 6 }}>
                $
              </Text>
              <TextInput
                style={{
                  flex: 1,
                  fontSize: 20,
                  fontWeight: "700",
                  color: "#0f172a",
                  paddingVertical: 14,
                }}
                placeholder="0"
                placeholderTextColor="#cbd5e1"
                keyboardType="numeric"
                value={monto}
                onChangeText={(t) => {
                  setMonto(t.replace(/[^0-9]/g, ""));
                  setSubmitError(null);
                  setSubmitOk(false);
                }}
              />
            </View>

            {mejorOferta !== null && mejorOferta > 0 && (
              <Text style={{ color: "#64748b", fontSize: 12, marginBottom: 12 }}>
                Tu oferta debe superar ${mejorOferta.toLocaleString("es-AR")}
              </Text>
            )}

            {submitError ? (
              <View
                style={{
                  backgroundColor: "#fef2f2",
                  borderWidth: 1,
                  borderColor: "#fecaca",
                  borderRadius: 10,
                  padding: 12,
                  marginBottom: 12,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <Ionicons name="alert-circle-outline" size={16} color="#dc2626" />
                <Text style={{ color: "#dc2626", fontSize: 13, flex: 1 }}>{submitError}</Text>
              </View>
            ) : submitOk ? (
              <View
                style={{
                  backgroundColor: "#f0fdf4",
                  borderWidth: 1,
                  borderColor: "#bbf7d0",
                  borderRadius: 10,
                  padding: 12,
                  marginBottom: 12,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <Ionicons name="checkmark-circle-outline" size={16} color="#15803d" />
                <Text style={{ color: "#15803d", fontSize: 13 }}>¡Puja registrada!</Text>
              </View>
            ) : null}

            <Pressable
              onPress={() => mutation.mutate()}
              disabled={!montoValido || mutation.isPending}
              style={{
                backgroundColor: montoValido ? "#1e3a8a" : "#e2e8f0",
                borderRadius: 16,
                paddingVertical: 16,
                alignItems: "center",
                marginBottom: insets.bottom + 32,
                opacity: mutation.isPending ? 0.7 : 1,
              }}
            >
              {mutation.isPending ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text
                  style={{
                    color: montoValido ? "#ffffff" : "#94a3b8",
                    fontSize: 16,
                    fontWeight: "700",
                  }}
                >
                  Pujar
                </Text>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}
