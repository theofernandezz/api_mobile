import { clienteApi, MiPuja } from "@/src/api/cliente";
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

const ESTADO_CONFIG: Record<
  MiPuja["estado"],
  { label: string; bg: string; color: string; icon: React.ComponentProps<typeof Ionicons>["name"] }
> = {
  ganando: {
    label: "Ganando",
    bg: "#dcfce7",
    color: "#15803d",
    icon: "trending-up-outline",
  },
  superada: {
    label: "Superada",
    bg: "#fef9c3",
    color: "#854d0e",
    icon: "trending-down-outline",
  },
  finalizada: {
    label: "Finalizada",
    bg: "#f1f5f9",
    color: "#64748b",
    icon: "checkmark-done-outline",
  },
  ganada: {
    label: "¡Ganaste!",
    bg: "#dbeafe",
    color: "#1e3a8a",
    icon: "trophy-outline",
  },
};

function EstadoBadge({ estado }: { estado: MiPuja["estado"] }) {
  const cfg = ESTADO_CONFIG[estado] ?? ESTADO_CONFIG.finalizada;
  return (
    <View
      style={{
        backgroundColor: cfg.bg,
        borderRadius: 20,
        paddingHorizontal: 10,
        paddingVertical: 3,
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        alignSelf: "flex-start",
      }}
    >
      <Ionicons name={cfg.icon} size={11} color={cfg.color} />
      <Text style={{ color: cfg.color, fontSize: 11, fontWeight: "700" }}>{cfg.label}</Text>
    </View>
  );
}

const CATEGORIA_LABEL: Record<string, string> = {
  comun: "Común",
  especial: "Especial",
  plata: "Plata",
  oro: "Oro",
  platino: "Platino",
};

function PujaCard({ item }: { item: MiPuja }) {
  return (
    <View
      style={{
        backgroundColor: "#ffffff",
        borderRadius: 14,
        padding: 16,
        marginBottom: 12,
        shadowColor: "#0f172a",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
      }}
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
          style={{ color: "#1e293b", fontSize: 14, fontWeight: "600", flex: 1, marginRight: 8 }}
          numberOfLines={2}
        >
          {item.descripcionProducto}
        </Text>
        <EstadoBadge estado={item.estado} />
      </View>
      <Text style={{ color: "#64748b", fontSize: 12, marginBottom: 8 }}>
        Subasta {CATEGORIA_LABEL[item.categoria_subasta] ?? item.categoria_subasta}
      </Text>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={{ color: "#1e3a8a", fontSize: 18, fontWeight: "800" }}>
          ${item.importe.toLocaleString("es-AR")}
        </Text>
        {item.fecha_subasta ? (
          <Text style={{ color: "#94a3b8", fontSize: 11 }}>
            {new Date(item.fecha_subasta).toLocaleDateString("es-AR", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
          </Text>
        ) : null}
      </View>

      {item.estado === "ganada" && (
        <View
          style={{
            marginTop: 12,
            paddingTop: 12,
            borderTopWidth: 1,
            borderTopColor: "#e2e8f0",
          }}
        >
          <Text style={{ color: "#1e3a8a", fontSize: 12, fontWeight: "700", marginBottom: 8 }}>
            MENSAJE DE PAGO
          </Text>
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 4 }}>
            <Text style={{ color: "#64748b", fontSize: 13 }}>Oferta ganadora</Text>
            <Text style={{ color: "#0f172a", fontSize: 13 }}>
              ${item.importe.toLocaleString("es-AR")}
            </Text>
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 4 }}>
            <Text style={{ color: "#64748b", fontSize: 13 }}>Comisión</Text>
            <Text style={{ color: "#0f172a", fontSize: 13 }}>
              ${item.comision?.toLocaleString("es-AR")}
            </Text>
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 8 }}>
            <Text style={{ color: "#64748b", fontSize: 13 }}>Envío</Text>
            <Text style={{ color: "#0f172a", fontSize: 13 }}>
              ${item.costo_envio?.toLocaleString("es-AR")}
            </Text>
          </View>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              paddingTop: 8,
              borderTopWidth: 1,
              borderTopColor: "#e2e8f0",
              marginBottom: 8,
            }}
          >
            <Text style={{ color: "#0f172a", fontSize: 14, fontWeight: "700" }}>Total a pagar</Text>
            <Text style={{ color: "#1e3a8a", fontSize: 14, fontWeight: "800" }}>
              ${item.total_a_pagar?.toLocaleString("es-AR")}
            </Text>
          </View>
          {item.direccion_envio ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Ionicons name="location-outline" size={13} color="#94a3b8" />
              <Text style={{ color: "#94a3b8", fontSize: 12 }}>
                Se envía a: {item.direccion_envio}
              </Text>
            </View>
          ) : null}
        </View>
      )}
    </View>
  );
}

export default function MisPujasScreen() {
  const token = useAuthStore((s) => s.token);
  const insets = useSafeAreaInsets();

  const { data, isLoading, refetch, isRefetching, isError } = useQuery({
    queryKey: ["mis-pujas"],
    queryFn: () => clienteApi.misPujas(token!),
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
            Mis pujas
          </Text>
          <Text style={{ color: "#64748b", fontSize: 14 }}>
            {data ? `${data.length} puja${data.length !== 1 ? "s" : ""}` : ""}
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
              No se pudieron cargar tus pujas. Verificá tu conexión.
            </Text>
            <Pressable onPress={() => refetch()} style={{ marginTop: 16 }}>
              <Text style={{ color: "#1e3a8a", fontWeight: "600" }}>Reintentar</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={data}
            keyExtractor={(item) => String(item.identificador)}
            renderItem={({ item }) => <PujaCard item={item} />}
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
                <Ionicons name="podium-outline" size={48} color="#cbd5e1" />
                <Text
                  style={{
                    color: "#94a3b8",
                    fontSize: 16,
                    fontWeight: "600",
                    marginTop: 16,
                  }}
                >
                  Todavía no hiciste pujas
                </Text>
                <Text
                  style={{
                    color: "#cbd5e1",
                    fontSize: 13,
                    marginTop: 6,
                    textAlign: "center",
                  }}
                >
                  Entrá a una subasta y hacé tu primera oferta.
                </Text>
              </View>
            }
          />
        )}
      </View>
    </>
  );
}
