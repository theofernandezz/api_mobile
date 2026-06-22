import { FormField } from "@/components/FormField";
import { OfflineBanner } from "@/components/OfflineBanner";
import { duenioApi } from "@/src/api/duenio";
import { ApiError } from "@/src/api/client";
import { cargarProductoSchema, CargarProductoFormData } from "@/src/schemas/duenio";
import { useAuthStore } from "@/src/store/auth";
import { Ionicons } from "@expo/vector-icons";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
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

export default function CargarProductoScreen() {
  const token = useAuthStore((s) => s.token);
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();

  const [isOffline, setIsOffline] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    formState: { errors },
    handleSubmit,
    setValue,
    watch,
    reset,
  } = useForm<CargarProductoFormData>({
    resolver: zodResolver(cargarProductoSchema),
    defaultValues: { descripcionCompleta: "" },
  });

  const descripcion = watch("descripcionCompleta");

  const mutation = useMutation({
    mutationFn: (values: CargarProductoFormData) =>
      duenioApi.cargarProducto(values, token!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["mis-productos"] });
      reset();
      router.replace("/(app)/duenio/mis-productos");
    },
    onError: (err) => {
      if (!(err instanceof ApiError)) return;
      if (err.status === 0) { setIsOffline(true); return; }
      setFormError(err.message);
    },
  });

  const onSubmit = (values: CargarProductoFormData) => {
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
                Cargar producto
              </Text>
              <Text style={{ color: "#64748b", fontSize: 14 }}>
                El producto quedará pendiente hasta la revisión de un empleado.
              </Text>
            </View>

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
                Datos del producto
              </Text>

              <FormField
                label="Descripción completa"
                leftIcon="document-text-outline"
                placeholder="Describí el producto con el mayor detalle posible..."
                value={descripcion}
                multiline
                numberOfLines={5}
                autoCapitalize="sentences"
                error={errors.descripcionCompleta?.message}
                onChangeText={(t) =>
                  setValue("descripcionCompleta", t, { shouldValidate: true })
                }
              />

              <View
                style={{
                  backgroundColor: "#f0f9ff",
                  borderRadius: 10,
                  padding: 12,
                  flexDirection: "row",
                  alignItems: "flex-start",
                  gap: 8,
                  marginTop: 8,
                }}
              >
                <Ionicons name="information-circle-outline" size={16} color="#0369a1" style={{ marginTop: 1 }} />
                <Text style={{ color: "#0369a1", fontSize: 12, flex: 1, lineHeight: 18 }}>
                  Un empleado revisará la descripción y, de aprobarse, el producto quedará disponible para subastas.
                </Text>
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
                  Enviar producto
                </Text>
              )}
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </>
  );
}
