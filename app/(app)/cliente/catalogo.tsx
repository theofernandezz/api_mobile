import { clienteApi, ItemCatalogo } from "@/src/api/cliente";
import { useAuthStore } from "@/src/store/auth";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { router, Stack, useLocalSearchParams } from "expo-router";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const CATEGORIA_LABEL: Record<string, string> = {
  comun: "Común",
  especial: "Especial",
  plata: "Plata",
  oro: "Oro",
  platino: "Platino",
};

function ItemCard({ item, subastaId }: { item: ItemCatalogo; subastaId: string }) {
  const descripcion = item.descripcionCatalogo ?? item.descripcionCompleta;
  return (
    <Pressable
      onPress={() =>
        router.push({
          pathname: "/(app)/cliente/detalle-item",
          params: { itemId: item.identificador, descripcion, subastaId },
        })
      }
      style={({ pressed }) => ({
        flex: 1,
        backgroundColor: "#ffffff",
        borderRadius: 14,
        padding: 14,
        margin: 6,
        opacity: pressed ? 0.85 : 1,
        shadowColor: "#0f172a",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
      })}
    >
      <View
        style={{
          backgroundColor: "#f1f5f9",
          borderRadius: 10,
          height: 80,
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 10,
        }}
      >
        <Ionicons name="cube-outline" size={32} color="#94a3b8" />
      </View>
      <Text
        style={{ color: "#1e293b", fontSize: 13, fontWeight: "600", marginBottom: 6 }}
        numberOfLines={2}
      >
        {descripcion}
      </Text>
      <Text style={{ color: "#64748b", fontSize: 11 }}>Precio base</Text>
      <Text style={{ color: "#1e3a8a", fontSize: 15, fontWeight: "700", marginTop: 2 }}>
        ${item.precioBase.toLocaleString("es-AR")}
      </Text>
      {item.subastado === "si" ? (
        <Text style={{ color: "#94a3b8", fontSize: 10, fontWeight: "700", marginTop: 4 }}>
          SUBASTADO
        </Text>
      ) : null}
    </Pressable>
  );
}

export default function CatalogoScreen() {
  const token = useAuthStore((s) => s.token);
  const insets = useSafeAreaInsets();
  const { subastaId, categoria, ubicacion } = useLocalSearchParams<{
    subastaId: string;
    categoria: string;
    ubicacion: string;
  }>();
  const titulo = `Subasta ${CATEGORIA_LABEL[categoria] ?? categoria ?? ""}`;

  const { data, isLoading, refetch, isRefetching, isError } = useQuery({
    queryKey: ["catalogo", subastaId],
    queryFn: () => clienteApi.catalogo(Number(subastaId), token!),
    enabled: !!token && !!subastaId,
  });

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={{ flex: 1, backgroundColor: "#f5f7ff" }}>
        <View
          style={{
            paddingTop: insets.top + 20,
            paddingHorizontal: 24,
            paddingBottom: 16,
          }}
        >
          <Pressable
            onPress={() => router.back()}
            style={{ alignSelf: "flex-start", marginBottom: 20, padding: 4 }}
          >
            <Ionicons name="arrow-back-outline" size={22} color="#64748b" />
          </Pressable>
          <Text
            style={{ color: "#0f172a", fontSize: 26, fontWeight: "700", marginBottom: 2 }}
            numberOfLines={1}
          >
            {titulo}
          </Text>
          <Text style={{ color: "#64748b", fontSize: 14 }}>
            {ubicacion ? `${ubicacion} · ` : ""}
            {data ? `${data.length} ítem${data.length !== 1 ? "s" : ""}` : ""}
          </Text>
        </View>

        {isLoading ? (
          <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
            <ActivityIndicator size="large" color="#1e3a8a" />
          </View>
        ) : isError ? (
          <View
            style={{
              flex: 1,
              justifyContent: "center",
              alignItems: "center",
              paddingHorizontal: 32,
            }}
          >
            <Ionicons name="alert-circle-outline" size={40} color="#dc2626" />
            <Text
              style={{ color: "#dc2626", fontSize: 14, textAlign: "center", marginTop: 12 }}
            >
              No se pudo cargar el catálogo. Verificá tu conexión.
            </Text>
            <Pressable onPress={() => refetch()} style={{ marginTop: 16 }}>
              <Text style={{ color: "#1e3a8a", fontWeight: "600" }}>Reintentar</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={data}
            keyExtractor={(item) => String(item.identificador)}
            numColumns={2}
            renderItem={({ item }) => <ItemCard item={item} subastaId={subastaId} />}
            contentContainerStyle={{
              paddingHorizontal: 18,
              paddingBottom: insets.bottom + 24,
              flexGrow: 1,
            }}
            refreshControl={
              <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor="#1e3a8a" />
            }
            ListEmptyComponent={
              <View
                style={{
                  flex: 1,
                  justifyContent: "center",
                  alignItems: "center",
                  paddingVertical: 60,
                }}
              >
                <Ionicons name="storefront-outline" size={48} color="#cbd5e1" />
                <Text
                  style={{
                    color: "#94a3b8",
                    fontSize: 16,
                    fontWeight: "600",
                    marginTop: 16,
                  }}
                >
                  Sin ítems en esta subasta
                </Text>
              </View>
            }
          />
        )}
      </View>
    </>
  );
}
