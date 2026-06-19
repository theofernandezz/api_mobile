import { useMutation } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from "react-native";

import { authApi } from "@/src/api/auth";
import { ApiError } from "@/src/api/client";
import { useAuthStore } from "@/src/store/auth";

export default function PendingScreen() {
  const router = useRouter();
  const pendingEmail = useAuthStore((s) => s.pendingEmail);
  const [token, setToken] = useState("");
  const [demoError, setDemoError] = useState<string | null>(null);

  const aprobarMutation = useMutation({
    mutationFn: () => authApi.aprobar(pendingEmail!),
    onSuccess: (data) => {
      router.push(`/activar/${data.token}`);
    },
    onError: (err: unknown) => {
      if (err instanceof ApiError) {
        setDemoError(err.message);
      } else {
        setDemoError("Error al conectar con el servidor");
      }
    },
  });

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      className="flex-1 bg-white"
      keyboardShouldPersistTaps="handled"
    >
      <View className="px-6 pt-16 pb-8 items-center">
        <Text className="text-6xl mb-6">📬</Text>

        <Text className="text-2xl font-bold text-gray-900 text-center mb-3">
          Registro enviado
        </Text>

        <Text className="text-sm text-gray-500 text-center leading-5 mb-2">
          Tu solicitud está siendo revisada por nuestro equipo.
        </Text>

        {pendingEmail ? (
          <Text className="text-sm font-medium text-blue-600 text-center mb-2">
            {pendingEmail}
          </Text>
        ) : null}

        <Text className="text-sm text-gray-500 text-center leading-5 mb-8">
          Cuando sea aprobada, te llegará un email con un link para crear tu contraseña e ingresar.
        </Text>

        <View className="bg-blue-50 rounded-2xl p-4 w-full mb-8">
          <Text className="text-xs font-semibold text-blue-700 mb-1">¿Qué sigue?</Text>
          <Text className="text-xs text-blue-600 leading-4">
            1. Un empleado valida tus datos y fotos del DNI.{"\n"}
            2. Te enviamos un email con un link de activación.{"\n"}
            3. Creás tu contraseña y ya podés ingresar.
          </Text>
        </View>

        {/* Botón demo */}
        {pendingEmail ? (
          <View className="w-full mb-6">
            <View className="flex-row items-center mb-3 gap-2">
              <View className="flex-1 h-px bg-gray-200" />
              <Text className="text-xs text-gray-400 font-medium">DEMO</Text>
              <View className="flex-1 h-px bg-gray-200" />
            </View>

            {demoError ? (
              <Text className="text-red-500 text-xs text-center mb-2">{demoError}</Text>
            ) : null}

            <Pressable
              onPress={() => { setDemoError(null); aprobarMutation.mutate(); }}
              disabled={aprobarMutation.isPending}
              className={`bg-emerald-500 rounded-xl py-4 items-center w-full ${aprobarMutation.isPending ? "opacity-60" : ""}`}
            >
              {aprobarMutation.isPending ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Text className="text-white font-bold text-base">Simular aprobación</Text>
                  <Text className="text-emerald-100 text-xs mt-0.5">
                    Aprueba la cuenta y envía el email
                  </Text>
                </>
              )}
            </Pressable>
          </View>
        ) : null}

        {/* Token manual */}
        <View className="w-full mb-6">
          <Text className="text-xs font-semibold text-gray-400 uppercase mb-2">
            ¿Ya recibiste el email?
          </Text>
          <TextInput
            value={token}
            onChangeText={(t) => setToken(t.trim())}
            placeholder="Pegá el token del link de activación"
            placeholderTextColor="#9ca3af"
            autoCapitalize="none"
            autoCorrect={false}
            className="border border-gray-300 rounded-xl px-4 py-3 text-sm text-gray-900 bg-white mb-3"
          />
          <Pressable
            onPress={() => router.push(`/activar/${token}`)}
            disabled={token.length < 10}
            className={`rounded-xl py-4 items-center w-full ${token.length < 10 ? "bg-blue-300" : "bg-blue-600"}`}
          >
            <Text className="text-white font-semibold text-base">Activar con token</Text>
          </Pressable>
        </View>

        <Pressable
          onPress={() => router.replace("/(auth)/login")}
          className="border border-gray-200 rounded-xl py-4 items-center w-full"
        >
          <Text className="text-gray-500 font-semibold text-base">
            Volver al inicio de sesión
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
