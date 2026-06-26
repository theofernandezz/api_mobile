import { authApi } from "@/src/api/auth";
import { useAuthStore } from "@/src/store/auth";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { router, Stack } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type AccionCardProps = {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  titulo: string;
  descripcion: string;
  onPress: () => void;
  color?: string;
};

function AccionCard({ icon, titulo, descripcion, onPress, color = "#1e3a8a" }: AccionCardProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        backgroundColor: "#ffffff",
        borderRadius: 16,
        padding: 18,
        marginBottom: 12,
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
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
          width: 44,
          height: 44,
          borderRadius: 12,
          backgroundColor: `${color}15`,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: "#0f172a", fontSize: 15, fontWeight: "700", marginBottom: 2 }}>
          {titulo}
        </Text>
        <Text style={{ color: "#64748b", fontSize: 12 }}>{descripcion}</Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color="#cbd5e1" />
    </Pressable>
  );
}

export default function HomeScreen() {
  const token = useAuthStore((s) => s.token);
  const logout = useAuthStore((s) => s.logout);
  const rol = useAuthStore((s) => s.rol);
  const setRol = useAuthStore((s) => s.setRol);
  const insets = useSafeAreaInsets();

  const { data, isLoading } = useQuery({
    queryKey: ["me"],
    queryFn: () => authApi.me(token!),
    enabled: !!token,
  });

  const handleLogout = async () => {
    await logout();
    router.replace("/(auth)/login");
  };

  const esDuenio = data?.es_duenio ?? false;
  const esCliente = data?.es_cliente ?? false;
  const puedeAlternar = esDuenio && esCliente;

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={{ flex: 1, backgroundColor: "#f5f7ff" }}
      >
        <View style={{ paddingHorizontal: 24, paddingTop: insets.top + 20, paddingBottom: 40 }}>
          {isLoading ? (
            <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 80 }}>
              <ActivityIndicator size="large" color="#1e3a8a" />
            </View>
          ) : (
            <>
              {/* Saludo */}
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  marginBottom: 24,
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ color: "#0f172a", fontSize: 26, fontWeight: "700", marginBottom: 2 }}>
                    ¡Hola{data?.nombre ? `, ${data.nombre.split(" ")[0]}` : ""}!
                  </Text>
                  <Text style={{ color: "#94a3b8", fontSize: 14 }}>{data?.email}</Text>
                </View>
                {!!data?.monto_multas_pendientes && (
                  <View
                    style={{
                      backgroundColor: "#fef2f2",
                      borderRadius: 12,
                      paddingHorizontal: 10,
                      paddingVertical: 8,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 6,
                      marginLeft: 12,
                    }}
                  >
                    <Ionicons name="warning-outline" size={16} color="#b91c1c" />
                    <Text style={{ color: "#b91c1c", fontSize: 12, fontWeight: "700" }}>
                      Debés ${data.monto_multas_pendientes.toLocaleString("es-AR")}
                    </Text>
                  </View>
                )}
              </View>

              {/* Switch de rol */}
              {(esDuenio || esCliente) && (
                <View
                  style={{
                    backgroundColor: "#ffffff",
                    borderRadius: 16,
                    padding: 4,
                    flexDirection: "row",
                    marginBottom: 24,
                    shadowColor: "#0f172a",
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.05,
                    shadowRadius: 8,
                    elevation: 2,
                  }}
                >
                  {esCliente && (
                    <Pressable
                      onPress={() => setRol("cliente")}
                      style={{
                        flex: 1,
                        paddingVertical: 10,
                        borderRadius: 12,
                        alignItems: "center",
                        backgroundColor: rol === "cliente" ? "#1e3a8a" : "transparent",
                      }}
                    >
                      <Text
                        style={{
                          color: rol === "cliente" ? "#ffffff" : "#64748b",
                          fontWeight: "700",
                          fontSize: 14,
                        }}
                      >
                        Cliente
                      </Text>
                    </Pressable>
                  )}
                  {esDuenio && (
                    <Pressable
                      onPress={() => setRol("duenio")}
                      style={{
                        flex: 1,
                        paddingVertical: 10,
                        borderRadius: 12,
                        alignItems: "center",
                        backgroundColor: rol === "duenio" ? "#1e3a8a" : "transparent",
                      }}
                    >
                      <Text
                        style={{
                          color: rol === "duenio" ? "#ffffff" : "#64748b",
                          fontWeight: "700",
                          fontSize: 14,
                        }}
                      >
                        Dueño
                      </Text>
                    </Pressable>
                  )}
                </View>
              )}

              {/* Acciones según rol */}
              {rol === "duenio" && esDuenio ? (
                <>
                  <Text
                    style={{
                      color: "#94a3b8",
                      fontSize: 10,
                      fontWeight: "700",
                      letterSpacing: 1.2,
                      textTransform: "uppercase",
                      marginBottom: 12,
                    }}
                  >
                    Panel dueño
                  </Text>
                  <AccionCard
                    icon="cube-outline"
                    titulo="Cargar producto"
                    descripcion="Enviá un producto para que un empleado lo revise"
                    onPress={() => router.push("/(app)/duenio/cargar-producto")}
                  />
                  <AccionCard
                    icon="list-outline"
                    titulo="Mis productos"
                    descripcion="Ver el estado de todos tus productos cargados"
                    onPress={() => router.push("/(app)/duenio/mis-productos")}
                  />
                  <AccionCard
                    icon="shield-checkmark-outline"
                    titulo="Seguro y ubicación"
                    descripcion="Dónde está guardado cada bien y qué póliza lo cubre"
                    onPress={() => router.push("/(app)/duenio/seguro-ubicacion")}
                    color="#0369a1"
                  />
                </>
              ) : rol === "cliente" && esCliente ? (
                <>
                  <Text
                    style={{
                      color: "#94a3b8",
                      fontSize: 10,
                      fontWeight: "700",
                      letterSpacing: 1.2,
                      textTransform: "uppercase",
                      marginBottom: 12,
                    }}
                  >
                    Panel cliente
                  </Text>
                  <AccionCard
                    icon="hammer-outline"
                    titulo="Subastas"
                    descripcion="Ver todos los productos disponibles"
                    onPress={() => router.push("/(app)/cliente/catalogo-general")}
                  />
                  <AccionCard
                    icon="podium-outline"
                    titulo="Mis pujas"
                    descripcion="Revisá el historial y estado de tus ofertas"
                    onPress={() => router.push("/(app)/cliente/mis-pujas")}
                    color="#0369a1"
                  />
                </>
              ) : (
                <View
                  style={{
                    backgroundColor: "#fef9c3",
                    borderRadius: 14,
                    padding: 18,
                    alignItems: "center",
                    marginBottom: 12,
                  }}
                >
                  <Text style={{ fontSize: 28, marginBottom: 8 }}>⏳</Text>
                  <Text style={{ color: "#854d0e", fontWeight: "700", fontSize: 15, marginBottom: 4 }}>
                    Cuenta pendiente de aprobación
                  </Text>
                  <Text style={{ color: "#854d0e", fontSize: 13, textAlign: "center" }}>
                    Un empleado debe verificar tu cuenta antes de que puedas operar.
                  </Text>
                </View>
              )}

              {/* Logout */}
              <Pressable
                onPress={handleLogout}
                style={{
                  marginTop: 16,
                  borderWidth: 1,
                  borderColor: "#e2e8f0",
                  borderRadius: 14,
                  paddingVertical: 14,
                  alignItems: "center",
                  flexDirection: "row",
                  justifyContent: "center",
                  gap: 8,
                }}
              >
                <Ionicons name="log-out-outline" size={18} color="#64748b" />
                <Text style={{ color: "#64748b", fontWeight: "600", fontSize: 14 }}>
                  Cerrar sesión
                </Text>
              </Pressable>
            </>
          )}
        </View>
      </ScrollView>
    </>
  );
}
