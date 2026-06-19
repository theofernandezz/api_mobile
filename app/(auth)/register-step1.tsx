import { CountryPicker } from "@/components/CountryPicker";
import { FormField } from "@/components/FormField";
import { OfflineBanner } from "@/components/OfflineBanner";
import { authApi } from "@/src/api/auth";
import { ApiError } from "@/src/api/client";
import { registerStep1Schema, RegisterStep1FormData } from "@/src/schemas/auth";
import { useAuthStore } from "@/src/store/auth";
import { Ionicons } from "@expo/vector-icons";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function RegisterStep1Screen() {
  const setPendingEmail = useAuthStore((s) => s.setPendingEmail);
  const clearDniPhotos = useAuthStore((s) => s.clearDniPhotos);
  const dniPhotos = useAuthStore((s) => s.dniPhotos);
  const insets = useSafeAreaInsets();

  const [isOffline, setIsOffline] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    formState: { errors },
    handleSubmit,
    setValue,
    watch,
  } = useForm<RegisterStep1FormData>({
    resolver: zodResolver(registerStep1Schema),
    defaultValues: { nombre: "", documento: "", email: "", direccion: "" },
  });

  const nombre = watch("nombre");
  const documento = watch("documento");
  const email = watch("email");
  const direccion = watch("direccion");
  const pais_id = watch("pais_id");

  const mutation = useMutation({
    mutationFn: authApi.etapa1,
    onSuccess: (_, variables) => {
      setPendingEmail(variables.email);
      clearDniPhotos();
      router.replace("/(auth)/pending");
    },
    onError: (err) => {
      if (!(err instanceof ApiError)) return;
      if (err.status === 0) { setIsOffline(true); return; }
      if (err.status === 409) { setFormError(err.message); return; }
    },
  });

  const onSubmit = (values: RegisterStep1FormData) => {
    setIsOffline(false);
    setFormError(null);
    mutation.mutate({
      ...values,
      foto_frontal: dniPhotos.frontal ?? "",
      foto_dorso: dniPhotos.dorso ?? "",
    });
  };

  return (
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
            <Pressable onPress={() => router.back()} style={{ alignSelf: "flex-start", marginBottom: 24, padding: 4 }}>
              <Ionicons name="arrow-back-outline" size={22} color="#64748b" />
            </Pressable>
            <Text style={{ color: "#0f172a", fontSize: 26, fontWeight: "700", marginBottom: 6 }}>
              Crear cuenta
            </Text>
            <Text style={{ color: "#64748b", fontSize: 14 }}>
              Completá tus datos y fotografiá tu DNI
            </Text>
          </View>

          {/* Personal data */}
          <SectionCard label="Datos personales">
            <FormField
              label="Nombre completo"
              leftIcon="person-outline"
              placeholder="Juan Pérez"
              value={nombre}
              autoCapitalize="words"
              error={errors.nombre?.message}
              onChangeText={(t) => {
                const filtered = t.replace(/[^a-zA-ZáéíóúÁÉÍÓÚüÜñÑ\s]/g, "");
                setValue("nombre", filtered, { shouldValidate: true });
              }}
            />
            <FormField
              label="Documento (DNI)"
              leftIcon="card-outline"
              placeholder="12345678"
              keyboardType="number-pad"
              maxLength={8}
              value={documento}
              error={errors.documento?.message}
              onChangeText={(t) => {
                const filtered = t.replace(/\D/g, "");
                setValue("documento", filtered, { shouldValidate: true });
              }}
            />
            <FormField
              label="Email"
              leftIcon="mail-outline"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="tu@email.com"
              value={email}
              error={errors.email?.message}
              onChangeText={(t) => setValue("email", t.trim(), { shouldValidate: true })}
            />
            <FormField
              label="Dirección (opcional)"
              leftIcon="location-outline"
              placeholder="Av. Corrientes 1234"
              autoCapitalize="sentences"
              value={direccion}
              error={errors.direccion?.message}
              onChangeText={(t) => setValue("direccion", t, { shouldValidate: true })}
            />
            <View style={{ marginBottom: 0 }}>
              <Text style={{ color: "#475569", fontSize: 14, fontWeight: "500", marginBottom: 6 }}>
                País (opcional)
              </Text>
              <CountryPicker
                value={pais_id}
                onChange={(p) => setValue("pais_id", p.numero)}
              />
            </View>
          </SectionCard>

          {/* DNI photos */}
          <SectionCard label="Fotos del DNI">
            <Text style={{ color: "#94a3b8", fontSize: 12, marginBottom: 14, lineHeight: 18 }}>
              Sacá la foto en el momento — no se permite subir imágenes desde la galería.
            </Text>
            <View style={{ flexDirection: "row", gap: 12 }}>
              <PhotoSlot
                label="Frente"
                base64={dniPhotos.frontal}
                onPress={() => router.push({ pathname: "/(auth)/camara", params: { lado: "frontal" } })}
              />
              <PhotoSlot
                label="Dorso"
                base64={dniPhotos.dorso}
                onPress={() => router.push({ pathname: "/(auth)/camara", params: { lado: "dorso" } })}
              />
            </View>
          </SectionCard>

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

          {/* CTA */}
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
              <Text style={{ color: "#ffffff", fontSize: 16, fontWeight: "700" }}>Registrarme</Text>
            )}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function SectionCard({ label, children }: { label: string; children: React.ReactNode }) {
  return (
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
        {label}
      </Text>
      {children}
    </View>
  );
}

function PhotoSlot({ label, base64, onPress }: { label: string; base64: string | null; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        flex: 1,
        borderRadius: 12,
        overflow: "hidden",
        borderWidth: 1.5,
        borderStyle: "dashed",
        borderColor: base64 ? "#16a34a" : "#cbd5e1",
        aspectRatio: 85.6 / 54,
      }}
    >
      {base64 ? (
        <>
          <Image
            source={{ uri: `data:image/jpeg;base64,${base64}` }}
            style={{ width: "100%", height: "100%" }}
            resizeMode="cover"
          />
          <View
            style={{
              position: "absolute",
              top: 0, left: 0, right: 0, bottom: 0,
              backgroundColor: "rgba(0,0,0,0.35)",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Ionicons name="checkmark-circle" size={20} color="#4ade80" />
            <Text style={{ color: "#ffffff", fontSize: 11, fontWeight: "600", marginTop: 4 }}>{label}</Text>
            <Text style={{ color: "rgba(255,255,255,0.7)", fontSize: 10, marginTop: 2 }}>Toca para reemplazar</Text>
          </View>
        </>
      ) : (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#f8faff", gap: 5 }}>
          <Ionicons name="camera-outline" size={22} color="#94a3b8" />
          <Text style={{ color: "#475569", fontSize: 11, fontWeight: "600" }}>{label}</Text>
          <Text style={{ color: "#94a3b8", fontSize: 10 }}>Toca para fotografiar</Text>
        </View>
      )}
    </Pressable>
  );
}
