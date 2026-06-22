import { FormField } from "@/components/FormField";
import { OfflineBanner } from "@/components/OfflineBanner";
import { api } from "@/src/api/client";
import { ApiError } from "@/src/api/client";
import { CATEGORIAS, crearSubastaSchema, CrearSubastaFormData } from "@/src/schemas/duenio";
import { useAuthStore } from "@/src/store/auth";
import { Ionicons } from "@expo/vector-icons";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { router, Stack } from "expo-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const CATEGORIA_LABELS: Record<string, string> = {
  comun: "Común",
  especial: "Especial",
  plata: "Plata",
  oro: "Oro",
  platino: "Platino",
};

export default function CrearSubastaScreen() {
  const token = useAuthStore((s) => s.token);
  const insets = useSafeAreaInsets();

  const [isOffline, setIsOffline] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const {
    formState: { errors },
    handleSubmit,
    setValue,
    watch,
    reset,
  } = useForm<CrearSubastaFormData>({
    resolver: zodResolver(crearSubastaSchema),
    defaultValues: { fecha: "", hora: "", categoria: "comun", ubicacion: "" },
  });

  const fecha = watch("fecha");
  const hora = watch("hora");
  const categoria = watch("categoria");
  const ubicacion = watch("ubicacion");

  const mutation = useMutation({
    mutationFn: (values: CrearSubastaFormData) =>
      api.postAuth<{ identificador: number }>(
        "/subastas",
        {
          fecha: values.fecha,
          hora: `${values.hora}:00`,
          categoria: values.categoria,
          ubicacion: values.ubicacion || undefined,
        },
        token!
      ),
    onSuccess: () => {
      setSuccess(true);
      reset();
    },
    onError: (err) => {
      if (!(err instanceof ApiError)) return;
      if (err.status === 0) { setIsOffline(true); return; }
      setFormError(err.message);
    },
  });

  const onSubmit = (values: CrearSubastaFormData) => {
    setIsOffline(false);
    setFormError(null);
    mutation.mutate(values);
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={{ flex: 1, backgroundColor: "#f5f7ff" }}>
        {isOffline && (
          <OfflineBanner onRetry={() => { setIsOffline(false); handleSubmit(onSubmit)(); }} />
        )}

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
            showsVerticalScrollIndicator={false}
          >
            {/* Header */}
            <View style={{ paddingTop: insets.top + 20, marginBottom: 28 }}>
              <Pressable
                onPress={() => router.back()}
                style={{ alignSelf: "flex-start", marginBottom: 24, padding: 4 }}
              >
                <Ionicons name="arrow-back-outline" size={22} color="#64748b" />
              </Pressable>
              <Text style={{ color: "#0f172a", fontSize: 26, fontWeight: "700", marginBottom: 6 }}>
                Crear subasta
              </Text>
              <Text style={{ color: "#64748b", fontSize: 14 }}>
                La fecha debe ser con al menos 10 días de anticipación.
              </Text>
            </View>

            {success && (
              <View
                style={{
                  backgroundColor: "#f0fdf4",
                  borderWidth: 1,
                  borderColor: "#86efac",
                  borderRadius: 12,
                  padding: 16,
                  marginBottom: 16,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 10,
                }}
              >
                <Ionicons name="checkmark-circle" size={22} color="#16a34a" />
                <Text style={{ color: "#15803d", fontSize: 14, fontWeight: "600", flex: 1 }}>
                  ¡Subasta creada exitosamente!
                </Text>
              </View>
            )}

            {/* Form card */}
            <View
              style={{
                backgroundColor: "#ffffff",
                borderRadius: 16,
                padding: 20,
                marginBottom: 16,
                shadowColor: "#0f172a",
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.05,
                shadowRadius: 12,
                elevation: 2,
              }}
            >
              <Text
                style={{
                  color: "#94a3b8",
                  fontSize: 10,
                  fontWeight: "700",
                  letterSpacing: 1.2,
                  textTransform: "uppercase",
                  marginBottom: 16,
                }}
              >
                Datos de la subasta
              </Text>

              <FormField
                label="Fecha"
                leftIcon="calendar-outline"
                placeholder="AAAA-MM-DD"
                value={fecha}
                keyboardType="numeric"
                maxLength={10}
                error={errors.fecha?.message}
                onChangeText={(t) => setValue("fecha", t, { shouldValidate: true })}
              />

              <FormField
                label="Hora"
                leftIcon="time-outline"
                placeholder="HH:MM  (ej: 10:30)"
                value={hora}
                keyboardType="numeric"
                maxLength={5}
                error={errors.hora?.message}
                onChangeText={(t) => setValue("hora", t, { shouldValidate: true })}
              />

              <FormField
                label="Ubicación (opcional)"
                leftIcon="location-outline"
                placeholder="Av. Corrientes 1234, CABA"
                value={ubicacion ?? ""}
                autoCapitalize="sentences"
                error={errors.ubicacion?.message}
                onChangeText={(t) => setValue("ubicacion", t, { shouldValidate: true })}
              />

              {/* Categoría selector */}
              <View style={{ marginBottom: 0 }}>
                <Text style={{ color: "#475569", fontSize: 14, fontWeight: "500", marginBottom: 8 }}>
                  Categoría
                </Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                  {CATEGORIAS.map((cat) => (
                    <Pressable
                      key={cat}
                      onPress={() => setValue("categoria", cat, { shouldValidate: true })}
                      style={{
                        paddingHorizontal: 14,
                        paddingVertical: 8,
                        borderRadius: 10,
                        borderWidth: 1.5,
                        borderColor: categoria === cat ? "#1e3a8a" : "#e2e8f0",
                        backgroundColor: categoria === cat ? "#eff6ff" : "#f8faff",
                      }}
                    >
                      <Text
                        style={{
                          color: categoria === cat ? "#1e3a8a" : "#64748b",
                          fontWeight: categoria === cat ? "700" : "500",
                          fontSize: 13,
                        }}
                      >
                        {CATEGORIA_LABELS[cat]}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                {errors.categoria?.message && (
                  <Text style={{ color: "#dc2626", fontSize: 12, marginTop: 4 }}>
                    {errors.categoria.message}
                  </Text>
                )}
              </View>
            </View>

            {formError ? (
              <View
                style={{
                  backgroundColor: "#fef2f2",
                  borderWidth: 1,
                  borderColor: "#fecaca",
                  borderRadius: 10,
                  paddingVertical: 10,
                  paddingHorizontal: 12,
                  marginBottom: 16,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <Ionicons name="alert-circle-outline" size={16} color="#dc2626" />
                <Text style={{ color: "#dc2626", fontSize: 13, flex: 1 }}>{formError}</Text>
              </View>
            ) : null}

            <Pressable
              onPress={handleSubmit(onSubmit)}
              disabled={mutation.isPending}
              style={{
                backgroundColor: "#1e3a8a",
                borderRadius: 16,
                paddingVertical: 16,
                alignItems: "center",
                opacity: mutation.isPending ? 0.7 : 1,
              }}
            >
              {mutation.isPending ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={{ color: "#ffffff", fontSize: 16, fontWeight: "700" }}>
                  Crear subasta
                </Text>
              )}
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </>
  );
}
