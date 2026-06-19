import { FormField } from "@/components/FormField";
import { OfflineBanner } from "@/components/OfflineBanner";
import { authApi } from "@/src/api/auth";
import { ApiError } from "@/src/api/client";
import { loginSchema, LoginFormData } from "@/src/schemas/auth";
import { useAuthStore } from "@/src/store/auth";
import { Ionicons } from "@expo/vector-icons";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { router } from "expo-router";
import { useRef, useState } from "react";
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

export default function LoginScreen() {
  const setToken = useAuthStore((s) => s.setToken);
  const [isOffline, setIsOffline] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const lastValuesRef = useRef<LoginFormData | null>(null);
  const insets = useSafeAreaInsets();

  const {
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const email = watch("email");
  const password = watch("password");

  const mutation = useMutation({
    mutationFn: authApi.login,
    onSuccess: async (data) => {
      await setToken(data.access_token);
      router.replace("/(app)");
    },
    onError: (err) => {
      if (!(err instanceof ApiError)) return;
      if (err.status === 0) { setIsOffline(true); return; }
      if (err.status === 403 && err.code === "VERIFICATION_PENDING") {
        router.push("/(auth)/pending");
        return;
      }
      if (err.status === 403 && err.code === "Cuenta rechazada") {
        setFormError("Tu cuenta fue rechazada");
        return;
      }
      if (err.status === 401) {
        setFormError("Email o contraseña incorrectos");
        return;
      }
    },
  });

  const onSubmit = (values: LoginFormData) => {
    setIsOffline(false);
    setFormError(null);
    lastValuesRef.current = values;
    mutation.mutate(values);
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#f5f7ff" }}>
      {isOffline && (
        <OfflineBanner
          onRetry={() => {
            setIsOffline(false);
            if (lastValuesRef.current) mutation.mutate(lastValuesRef.current);
          }}
        />
      )}

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Brand */}
          <View style={{ alignItems: "center", paddingTop: insets.top + 48, marginBottom: 44 }}>
            <View
              style={{
                width: 72,
                height: 72,
                borderRadius: 22,
                backgroundColor: "#1e3a8a",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 20,
              }}
            >
              <Ionicons name="hammer-outline" size={30} color="#ffffff" />
            </View>
            <Text style={{ color: "#0f172a", fontSize: 26, fontWeight: "700" }}>Subastas</Text>
            <Text style={{ color: "#64748b", fontSize: 14, marginTop: 6 }}>
              Iniciá sesión para continuar
            </Text>
          </View>

          {/* Fields */}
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
            label="Contraseña"
            leftIcon="lock-closed-outline"
            secureTextEntry
            placeholder="Tu contraseña"
            value={password}
            error={errors.password?.message}
            onChangeText={(t) => setValue("password", t, { shouldValidate: true })}
          />

          <Pressable style={{ alignSelf: "flex-end", marginTop: -8, marginBottom: 24 }}>
            <Text style={{ color: "#1e3a8a", fontSize: 13, fontWeight: "500" }}>
              ¿Olvidaste tu contraseña?
            </Text>
          </Pressable>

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
              <Text style={{ color: "#ffffff", fontSize: 16, fontWeight: "700" }}>Ingresar</Text>
            )}
          </Pressable>

          <View style={{ flexDirection: "row", alignItems: "center", marginVertical: 24, gap: 12 }}>
            <View style={{ flex: 1, height: 1, backgroundColor: "#e2e8f0" }} />
            <Text style={{ color: "#94a3b8", fontSize: 12 }}>o</Text>
            <View style={{ flex: 1, height: 1, backgroundColor: "#e2e8f0" }} />
          </View>

          <Pressable
            onPress={() => router.push("/(auth)/register-step1")}
            style={{ borderWidth: 1.5, borderColor: "#c7d2e8", borderRadius: 14, paddingVertical: 14, alignItems: "center", backgroundColor: "#ffffff", marginBottom: 32 }}
          >
            <Text style={{ color: "#1e3a8a", fontSize: 15, fontWeight: "600" }}>
              Crear cuenta nueva
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
