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

function ProductoCard({ item }: { item: MiProducto }) {
  const tieneInfo = item.sector_nombre || item.seguro_compania;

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
      <Text
        style={{ color: "#1e293b", fontSize: 14, fontWeight: "600", lineHeight: 20, marginBottom: 10 }}
        numberOfLines={2}
      >
        {item.descripcionCompleta}
      </Text>

      {tieneInfo ? (
        <>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <Ionicons name="location-outline" size={16} color="#0369a1" />
            <Text style={{ color: "#0f172a", fontSize: 13, fontWeight: "600" }}>
              {item.sector_nombre ?? "Sin ubicación asignada"}
            </Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Ionicons name="shield-checkmark-outline" size={16} color="#0369a1" />
            <Text style={{ color: "#0f172a", fontSize: 13, fontWeight: "600" }}>
              {item.seguro_compania
                ? `${item.seguro_compania} · Póliza ${item.seguro_nro_poliza}`
                : "Sin póliza asignada"}
            </Text>
          </View>
        </>
      ) : (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Ionicons name="time-outline" size={16} color="#94a3b8" />
          <Text style={{ color: "#94a3b8", fontSize: 13 }}>
            Todavía no fue recibido en depósito
          </Text>
        </View>
      )}
    </View>
  );
}

export default function SeguroUbicacionScreen() {
  const token = useAuthStore((s) => s.token);
  const insets = useSafeAreaInsets();

  const { data, isLoading, refetch, isRefetching, isError } = useQuery({
    queryKey: ["mis-productos"],
    queryFn: () => duenioApi.misProductos(token!),
    enabled: !!token,
  });

  const aprobados = data?.filter((p) => p.estado === "aprobado") ?? [];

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
            Seguro y ubicación
          </Text>
          <Text style={{ color: "#64748b", fontSize: 14 }}>
            Dónde está guardado cada bien aceptado y qué póliza lo cubre
          </Text>
        </View>

        {isLoading ? (
          <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
            <ActivityIndicator size="large" color="#1e3a8a" />
          </View>
        ) : isError ? (
          <View style={{ flex: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: 32 }}>
            <Ionicons name="alert-circle-outline" size={40} color="#dc2626" />
            <Text style={{ color: "#dc2626", fontSize: 14, textAlign: "center", marginTop: 12 }}>
              No se pudo cargar la información. Verificá tu conexión.
            </Text>
            <Pressable onPress={() => refetch()} style={{ marginTop: 16 }}>
              <Text style={{ color: "#1e3a8a", fontWeight: "600" }}>Reintentar</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={aprobados}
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
                <Ionicons name="shield-checkmark-outline" size={48} color="#cbd5e1" />
                <Text style={{ color: "#94a3b8", fontSize: 16, fontWeight: "600", marginTop: 16 }}>
                  Todavía no tenés productos aceptados
                </Text>
                <Text style={{ color: "#cbd5e1", fontSize: 13, marginTop: 6, textAlign: "center" }}>
                  Cuando la empresa acepte un producto, vas a ver acá su ubicación y seguro.
                </Text>
              </View>
            }
          />
        )}
      </View>
    </>
  );
}
