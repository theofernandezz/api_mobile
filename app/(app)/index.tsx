import { useQuery } from "@tanstack/react-query";
import { Stack, useRouter } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";

import { authApi } from "@/src/api/auth";
import { useAuthStore } from "@/src/store/auth";

export default function HomeScreen() {
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const logout = useAuthStore((s) => s.logout);

  const { data, isLoading } = useQuery({
    queryKey: ["me"],
    queryFn: () => authApi.me(token!),
    enabled: !!token,
  });

  const handleLogout = async () => {
    await logout();
    router.replace("/(auth)/login");
  };

  return (
    <>
      <Stack.Screen options={{ title: "Inicio", headerShown: false }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        className="flex-1 bg-gray-50"
      >
        <View className="px-6 pt-16 pb-10">
          {isLoading ? (
            <View className="flex-1 items-center justify-center py-20">
              <ActivityIndicator size="large" color="#2563EB" />
            </View>
          ) : (
            <>
              <Text className="text-2xl font-bold text-gray-900 text-center mb-1">
                ¡Bienvenido{data?.nombre ? `, ${data.nombre.split(" ")[0]}` : ""}!
              </Text>
              <Text className="text-sm text-gray-400 text-center mb-10">
                {data?.email}
              </Text>

              {/* En desarrollo banner */}
              <View className="bg-amber-50 border border-amber-200 rounded-2xl p-5 mb-6 items-center">
                <Text className="text-3xl mb-3">🚧</Text>
                <Text className="text-base font-bold text-amber-800 mb-1">
                  En desarrollo
                </Text>
                <Text className="text-sm text-amber-700 text-center leading-5">
                  Las funcionalidades de subastas estarán disponibles próximamente.
                </Text>
              </View>

              <Pressable
                onPress={handleLogout}
                className="border border-blue-600 rounded-xl py-4 items-center w-full"
              >
                <Text className="text-blue-600 font-semibold text-base">Cerrar sesión</Text>
              </Pressable>
            </>
          )}
        </View>
      </ScrollView>
    </>
  );
}
