import { clienteApi, ItemCatalogo } from "@/src/api/cliente";
import { useAuthStore } from "@/src/store/auth";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { router, Stack } from "expo-router";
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

function ItemCard({ item }: { item: ItemCatalogo }) {
  const descripcion = item.descripcionCatalogo ?? item.descripcionCompleta;
  return (
    <Pressable
      onPress={() =>
        router.push({
          pathname: "/(app)/cliente/detalle-item",
          params: { itemId: item.identificador, descripcion, subastaId: item.subasta_id },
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
      {item.categoria_subasta ? (
        <View
          style={{
            backgroundColor: "#eff6ff",
            borderRadius: 8,
            paddingHorizontal: 8,
            paddingVertical: 3,
            alignSelf: "flex-start",
            marginBottom: 6,
          }}
        >
          <Text style={{ color: "#1e3a8a", fontSize: 10, fontWeight: "700" }}>
            {CATEGORIA_LABEL[item.categoria_subasta] ?? item.categoria_subasta}
          </Text>
        </View>
      ) : null}
      <Text
        style={{ color: "#1e293b", fontSize: 13, fontWeight: "600", marginBottom: 6 }}
        numberOfLines={2}
      >
        {descripcion}
      </Text>
      <Text style={{ color: "#64748b", fontSize: 11 }}>Precio base</Text>
      <Text style={{ color: "#1e3a8a", fontSize: 15, fontWeight: "700", marginTop: 2 }}>
        {item.moneda === "USD" ? "US$" : "$"}
        {item.precioBase.toLocaleString("es-AR")}
      </Text>
      {item.subastado === "si" ? (
        <Text style={{ color: "#94a3b8", fontSize: 10, fontWeight: "700", marginTop: 4 }}>
          SUBASTADO
        </Text>
      ) : null}
    </Pressable>
  );
}

export default function CatalogoGeneralScreen() {
  const token = useAuthStore((s) => s.token);
  const insets = useSafeAreaInsets();

  const { data, isLoading, refetch, isRefetching, isError } = useQuery({
    queryKey: ["catalogo-general"],
    queryFn: () => clienteApi.catalogoGeneral(token!),
    enabled: !!token,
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
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "flex-end",
            }}
          >
            <View>
              <Text style={{ color: "#0f172a", fontSize: 26, fontWeight: "700", marginBottom: 2 }}>
                Catálogo
              </Text>
              <Text style={{ color: "#64748b", fontSize: 14 }}>
                {data ? `${data.length} ítem${data.length !== 1 ? "s" : ""} disponible${data.length !== 1 ? "s" : ""}` : ""}
              </Text>
            </View>
            <Pressable onPress={() => router.push("/(app)/cliente/listado-subastas")}>
              <Text style={{ color: "#1e3a8a", fontSize: 12, fontWeight: "600" }}>
                Ver por subasta →
              </Text>
            </Pressable>
          </View>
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
            renderItem={({ item }) => <ItemCard item={item} />}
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
                  Sin ítems disponibles
                </Text>
              </View>
            }
          />
        )}
      </View>
    </>
  );
}
