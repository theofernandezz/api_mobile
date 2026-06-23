import { duenioApi, MiProducto } from "@/src/api/duenio";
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
  MiProducto["estado"],
  { label: string; bg: string; color: string }
> = {
  pendiente: { label: "Pendiente de revisión", bg: "#fef9c3", color: "#854d0e" },
  aprobado: { label: "Aceptado", bg: "#dcfce7", color: "#15803d" },
  rechazado: { label: "Rechazado", bg: "#fee2e2", color: "#b91c1c" },
};

function EstadoBadge({ estado }: { estado: MiProducto["estado"] }) {
  const cfg = ESTADO_CONFIG[estado];
  return (
    <View
      style={{
        backgroundColor: cfg.bg,
        borderRadius: 20,
        paddingHorizontal: 10,
        paddingVertical: 3,
        alignSelf: "flex-start",
      }}
    >
      <Text style={{ color: cfg.color, fontSize: 11, fontWeight: "700" }}>{cfg.label}</Text>
    </View>
  );
}

function ProductoCard({ item }: { item: MiProducto }) {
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
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
        <Text style={{ color: "#94a3b8", fontSize: 11, fontWeight: "600" }}>
          #{item.identificador}
        </Text>
        <EstadoBadge estado={item.estado} />
      </View>
      <Text
        style={{ color: "#1e293b", fontSize: 14, fontWeight: "600", lineHeight: 20, marginBottom: 2 }}
        numberOfLines={2}
      >
        {item.titulo ?? item.descripcionCompleta}
      </Text>
      <Text style={{ color: "#64748b", fontSize: 12, marginBottom: 4 }} numberOfLines={3}>
        {item.descripcionCompleta}
      </Text>
      <View style={{ flexDirection: "row", gap: 12, marginBottom: 4 }}>
        {item.categoria && (
          <Text style={{ color: "#94a3b8", fontSize: 11, textTransform: "capitalize" }}>
            {item.categoria}
          </Text>
        )}
        {item.valor_estimado != null && (
          <Text style={{ color: "#94a3b8", fontSize: 11 }}>
            Est. ${item.valor_estimado.toLocaleString("es-AR")}
          </Text>
        )}
        <Text style={{ color: "#94a3b8", fontSize: 11 }}>
          {item.cantidad_fotos} foto{item.cantidad_fotos !== 1 ? "s" : ""}
        </Text>
      </View>
      {item.estado === "aprobado" && item.descripcionCatalogo && item.descripcionCatalogo !== "No Posee" && (
        <Text style={{ color: "#64748b", fontSize: 12, marginTop: 4 }} numberOfLines={2}>
          Catálogo: {item.descripcionCatalogo}
        </Text>
      )}
      {item.estado === "aprobado" && item.subasta_id && (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 }}>
          <Ionicons name="hammer-outline" size={13} color="#0369a1" />
          <Text style={{ color: "#0369a1", fontSize: 12, fontWeight: "600" }}>
            Asignado a subasta del{" "}
            {item.fecha_subasta ? new Date(item.fecha_subasta).toLocaleDateString("es-AR") : "—"}
          </Text>
        </View>
      )}
      {item.estado === "aprobado" && !item.subasta_id && (
        <Text style={{ color: "#94a3b8", fontSize: 12, marginTop: 6 }}>
          Aceptado, esperando asignación a una subasta
        </Text>
      )}
      {item.estado === "rechazado" && item.motivo_rechazo && (
        <View
          style={{
            backgroundColor: "#fef2f2",
            borderRadius: 10,
            padding: 10,
            marginTop: 6,
            flexDirection: "row",
            alignItems: "flex-start",
            gap: 6,
          }}
        >
          <Ionicons name="alert-circle-outline" size={14} color="#b91c1c" />
          <Text style={{ color: "#b91c1c", fontSize: 12, flex: 1 }}>{item.motivo_rechazo}</Text>
        </View>
      )}
      {item.fecha && (
        <Text style={{ color: "#94a3b8", fontSize: 11, marginTop: 6 }}>
          Cargado: {new Date(item.fecha).toLocaleDateString("es-AR")}
        </Text>
      )}
    </View>
  );
}

export default function MisProductosScreen() {
  const token = useAuthStore((s) => s.token);
  const insets = useSafeAreaInsets();

  const { data, isLoading, refetch, isRefetching, isError } = useQuery({
    queryKey: ["mis-productos"],
    queryFn: () => duenioApi.misProductos(token!),
    enabled: !!token,
  });

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={{ flex: 1, backgroundColor: "#f5f7ff" }}>
        {/* Header */}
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
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <View>
              <Text style={{ color: "#0f172a", fontSize: 26, fontWeight: "700", marginBottom: 2 }}>
                Mis productos
              </Text>
              <Text style={{ color: "#64748b", fontSize: 14 }}>
                {data ? `${data.length} producto${data.length !== 1 ? "s" : ""}` : ""}
              </Text>
            </View>
            <Pressable
              onPress={() => router.push("/(app)/duenio/cargar-producto")}
              style={{
                backgroundColor: "#1e3a8a",
                borderRadius: 12,
                paddingHorizontal: 14,
                paddingVertical: 10,
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Ionicons name="add" size={18} color="#ffffff" />
              <Text style={{ color: "#ffffff", fontSize: 13, fontWeight: "700" }}>Nuevo</Text>
            </Pressable>
          </View>
        </View>

        {isLoading ? (
          <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
            <ActivityIndicator size="large" color="#1e3a8a" />
          </View>
        ) : isError ? (
          <View style={{ flex: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: 32 }}>
            <Ionicons name="alert-circle-outline" size={40} color="#dc2626" />
            <Text style={{ color: "#dc2626", fontSize: 14, textAlign: "center", marginTop: 12 }}>
              No se pudieron cargar los productos. Verificá tu conexión.
            </Text>
            <Pressable onPress={() => refetch()} style={{ marginTop: 16 }}>
              <Text style={{ color: "#1e3a8a", fontWeight: "600" }}>Reintentar</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={data}
            keyExtractor={(item) => String(item.identificador)}
            renderItem={({ item }) => <ProductoCard item={item} />}
            contentContainerStyle={{
              paddingHorizontal: 24,
              paddingBottom: insets.bottom + 24,
              flexGrow: 1,
            }}
            refreshControl={
              <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor="#1e3a8a" />
            }
            ListEmptyComponent={
              <View style={{ flex: 1, justifyContent: "center", alignItems: "center", paddingVertical: 60 }}>
                <Ionicons name="cube-outline" size={48} color="#cbd5e1" />
                <Text style={{ color: "#94a3b8", fontSize: 16, fontWeight: "600", marginTop: 16 }}>
                  Todavía no cargaste productos
                </Text>
                <Text style={{ color: "#cbd5e1", fontSize: 13, marginTop: 6, textAlign: "center" }}>
                  Tocá "Nuevo" para agregar tu primer producto.
                </Text>
              </View>
            }
          />
        )}
      </View>
    </>
  );
}
