import { clienteApi, Subasta } from "@/src/api/cliente";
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

function EstadoBadge({ estado }: { estado: string }) {
  const activa = estado === "abierta";
  return (
    <View
      style={{
        backgroundColor: activa ? "#dcfce7" : "#f1f5f9",
        borderRadius: 20,
        paddingHorizontal: 10,
        paddingVertical: 3,
        alignSelf: "flex-start",
      }}
    >
      <Text
        style={{
          color: activa ? "#15803d" : "#64748b",
          fontSize: 11,
          fontWeight: "700",
          textTransform: "capitalize",
        }}
      >
        {activa ? "Abierta" : "Cerrada"}
      </Text>
    </View>
  );
}

function SubastaCard({ item }: { item: Subasta }) {
  return (
    <Pressable
      onPress={() =>
        router.push({
          pathname: "/(app)/cliente/catalogo",
          params: {
            subastaId: item.identificador,
            categoria: item.categoria,
            ubicacion: item.ubicacion ?? "",
          },
        })
      }
      style={({ pressed }) => ({
        backgroundColor: "#ffffff",
        borderRadius: 14,
        padding: 16,
        marginBottom: 12,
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
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: 8,
        }}
      >
        <Text
          style={{ color: "#1e293b", fontSize: 15, fontWeight: "700", flex: 1, marginRight: 8 }}
          numberOfLines={2}
        >
          Subasta {CATEGORIA_LABEL[item.categoria] ?? item.categoria}
        </Text>
        <EstadoBadge estado={item.estado} />
      </View>
      {item.ubicacion ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 4 }}>
          <Ionicons name="location-outline" size={13} color="#94a3b8" />
          <Text style={{ color: "#94a3b8", fontSize: 12 }}>{item.ubicacion}</Text>
        </View>
      ) : null}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Ionicons name="calendar-outline" size={13} color="#94a3b8" />
        <Text style={{ color: "#94a3b8", fontSize: 12 }}>
          {new Date(item.fecha).toLocaleDateString("es-AR", {
            day: "2-digit",
            month: "long",
            year: "numeric",
          })}{" "}
          · {item.hora.slice(0, 5)}
        </Text>
      </View>
      <View style={{ flexDirection: "row", justifyContent: "flex-end", marginTop: 10 }}>
        <Text style={{ color: "#1e3a8a", fontSize: 12, fontWeight: "600" }}>
          Ver catálogo →
        </Text>
      </View>
    </Pressable>
  );
}

export default function ListadoSubastasScreen() {
  const token = useAuthStore((s) => s.token);
  const insets = useSafeAreaInsets();

  const { data, isLoading, refetch, isRefetching, isError } = useQuery({
    queryKey: ["subastas"],
    queryFn: () => clienteApi.subastas(token!),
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
          <Text style={{ color: "#0f172a", fontSize: 26, fontWeight: "700", marginBottom: 2 }}>
            Subastas
          </Text>
          <Text style={{ color: "#64748b", fontSize: 14 }}>
            {data ? `${data.length} subasta${data.length !== 1 ? "s" : ""} disponible${data.length !== 1 ? "s" : ""}` : ""}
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
              No se pudieron cargar las subastas. Verificá tu conexión.
            </Text>
            <Pressable onPress={() => refetch()} style={{ marginTop: 16 }}>
              <Text style={{ color: "#1e3a8a", fontWeight: "600" }}>Reintentar</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={data}
            keyExtractor={(item) => String(item.identificador)}
            renderItem={({ item }) => <SubastaCard item={item} />}
            contentContainerStyle={{
              paddingHorizontal: 24,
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
                <Ionicons name="hammer-outline" size={48} color="#cbd5e1" />
                <Text
                  style={{
                    color: "#94a3b8",
                    fontSize: 16,
                    fontWeight: "600",
                    marginTop: 16,
                  }}
                >
                  No hay subastas disponibles
                </Text>
                <Text
                  style={{
                    color: "#cbd5e1",
                    fontSize: 13,
                    marginTop: 6,
                    textAlign: "center",
                  }}
                >
                  Volvé más tarde para ver las próximas subastas.
                </Text>
              </View>
            }
          />
        )}
      </View>
    </>
  );
}
