import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { FormField } from "@/components/FormField";
import { authApi } from "@/src/api/auth";
import { ApiError } from "@/src/api/client";
import { activarSchema, ActivarFormData } from "@/src/schemas/auth";

export default function ActivarScreen() {
  const router = useRouter();
  const { token } = useLocalSearchParams<{ token: string }>();
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const {
    data: tokenData,
    isLoading: isValidating,
    error: tokenError,
  } = useQuery({
    queryKey: ["activar", token],
    queryFn: () => authApi.validarToken(token!),
    retry: false,
    enabled: !!token,
  });

  const {
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ActivarFormData>({
    resolver: zodResolver(activarSchema),
    defaultValues: { nueva_password: "", confirmar_password: "" },
  });

  const passwordValue = watch("nueva_password");
  const confirmValue = watch("confirmar_password");

  const mutation = useMutation({
    mutationFn: (data: ActivarFormData) =>
      authApi.activarCuenta(token!, data.nueva_password),
    onSuccess: () => {
      setSuccess(true);
      setTimeout(() => router.replace("/(auth)/login"), 2000);
    },
    onError: (err: unknown) => {
      if (err instanceof ApiError) {
        if (err.code === "TOKEN_USED") {
          setMutationError("Este link ya fue utilizado. Iniciá sesión directamente.");
        } else if (err.code === "TOKEN_EXPIRED") {
          setMutationError("El link expiró. Contactá con soporte para recibir uno nuevo.");
        } else {
          setMutationError(err.message);
        }
      } else {
        setMutationError("Ocurrió un error inesperado");
      }
    },
  });

  if (isValidating) {
    return (
      <View className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator size="large" color="#2563eb" />
        <Text className="text-gray-500 mt-4 text-sm">Validando link...</Text>
      </View>
    );
  }

  if (tokenError || !tokenData) {
    const errCode = tokenError instanceof ApiError ? tokenError.code : null;
    const msg =
      errCode === "TOKEN_USED"
        ? "Este link ya fue utilizado."
        : errCode === "TOKEN_EXPIRED"
        ? "Este link expiró (24 horas)."
        : "Link inválido o expirado.";

    return (
      <View className="flex-1 bg-white items-center justify-center px-6">
        <Text className="text-5xl mb-5">🔒</Text>
        <Text className="text-xl font-bold text-gray-900 text-center mb-3">
          Link no válido
        </Text>
        <Text className="text-sm text-gray-500 text-center mb-8 leading-5">{msg}</Text>
        <Pressable
          onPress={() => router.replace("/(auth)/login")}
          className="bg-blue-600 rounded-xl py-4 px-8 items-center"
        >
          <Text className="text-white font-semibold text-base">Ir al inicio de sesión</Text>
        </Pressable>
      </View>
    );
  }

  if (success) {
    return (
      <View className="flex-1 bg-white items-center justify-center px-6">
        <Text className="text-6xl mb-5">🎉</Text>
        <Text className="text-xl font-bold text-gray-900 text-center mb-3">
          ¡Contraseña creada!
        </Text>
        <Text className="text-sm text-gray-500 text-center leading-5">
          Redirigiendo al inicio de sesión...
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      className="flex-1 bg-white"
      keyboardShouldPersistTaps="handled"
    >
      <View className="px-6 pt-14 pb-10">
        <Text className="text-3xl font-bold text-gray-900 text-center mb-2">
          Crear contraseña
        </Text>
        <Text className="text-sm text-gray-500 text-center mb-1">
          Tu acceso fue aprobado
        </Text>
        <Text className="text-sm text-blue-600 font-medium text-center mb-8">
          {tokenData.email}
        </Text>

        {mutationError ? (
          <Text className="text-red-500 text-sm text-center mb-4">{mutationError}</Text>
        ) : null}

        <FormField
          label="Nueva contraseña"
          value={passwordValue}
          onChangeText={(t) => setValue("nueva_password", t, { shouldValidate: true })}
          error={errors.nueva_password?.message}
          secureTextEntry
          placeholder="Mínimo 8 caracteres"
        />

        <FormField
          label="Confirmar contraseña"
          value={confirmValue}
          onChangeText={(t) => setValue("confirmar_password", t, { shouldValidate: true })}
          error={errors.confirmar_password?.message}
          secureTextEntry
          placeholder="Repetí la contraseña"
        />

        <Pressable
          onPress={handleSubmit((data) => mutation.mutate(data))}
          disabled={mutation.isPending}
          className={`bg-blue-600 rounded-xl py-4 items-center mt-2 ${mutation.isPending ? "opacity-50" : ""}`}
        >
          {mutation.isPending ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text className="text-white font-semibold text-base">Guardar contraseña</Text>
          )}
        </Pressable>
      </View>
    </ScrollView>
  );
}
