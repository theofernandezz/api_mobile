import { authApi, PaisItem } from "@/src/api/auth";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface CountryPickerProps {
  value: number | undefined;
  onChange: (pais: PaisItem) => void;
}

export function CountryPicker({ value, onChange }: CountryPickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const insets = useSafeAreaInsets();

  // TODO: reemplazar con API cuando la tabla paises tenga datos
  const PAISES_FALLBACK = [
    { numero: 1, nombre: "Argentina" },
    { numero: 2, nombre: "Brasil" },
    { numero: 3, nombre: "Uruguay" },
  ];

  const { data: paises = PAISES_FALLBACK, isLoading } = useQuery({
    queryKey: ["paises"],
    queryFn: authApi.getPaises,
    staleTime: Infinity,
    placeholderData: PAISES_FALLBACK,
  });

  const selected = paises.find((p) => p.numero === value);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return paises;
    return paises.filter((p) => p.nombre.toLowerCase().includes(q));
  }, [paises, search]);

  const handleSelect = (pais: PaisItem) => {
    onChange(pais);
    setOpen(false);
    setSearch("");
  };

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        style={{
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: "#ffffff",
          borderRadius: 12,
          borderWidth: 1.5,
          borderColor: "#e2e8f0",
          paddingVertical: 14,
          paddingHorizontal: 14,
          marginBottom: 16,
          gap: 10,
        }}
      >
        <Ionicons name="globe-outline" size={20} color="#94a3b8" />
        <Text
          style={{
            flex: 1,
            fontSize: 15,
            color: selected ? "#0f172a" : "#cbd5e1",
          }}
        >
          {selected ? selected.nombre : "País (opcional)"}
        </Text>
        {isLoading ? (
          <ActivityIndicator size="small" color="#94a3b8" />
        ) : (
          <Ionicons name="chevron-down-outline" size={16} color="#94a3b8" />
        )}
      </Pressable>

      <Modal visible={open} animationType="slide" presentationStyle="pageSheet">
        <View style={{ flex: 1, backgroundColor: "#f5f7ff", paddingTop: insets.top + 16 }}>
          {/* Header */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              paddingHorizontal: 20,
              marginBottom: 16,
              gap: 12,
            }}
          >
            <Text style={{ flex: 1, fontSize: 18, fontWeight: "700", color: "#0f172a" }}>
              Seleccioná un país
            </Text>
            <Pressable
              onPress={() => { setOpen(false); setSearch(""); }}
              style={{ padding: 4 }}
            >
              <Ionicons name="close-circle" size={26} color="#94a3b8" />
            </Pressable>
          </View>

          {/* Search */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: "#ffffff",
              borderRadius: 12,
              borderWidth: 1.5,
              borderColor: "#e2e8f0",
              marginHorizontal: 20,
              marginBottom: 12,
              paddingHorizontal: 12,
              gap: 8,
            }}
          >
            <Ionicons name="search-outline" size={18} color="#94a3b8" />
            <TextInput
              style={{ flex: 1, fontSize: 15, color: "#0f172a", paddingVertical: 12 }}
              placeholder="Buscar país..."
              placeholderTextColor="#cbd5e1"
              value={search}
              onChangeText={setSearch}
              autoFocus
              autoCorrect={false}
            />
            {search.length > 0 && (
              <Pressable onPress={() => setSearch("")}>
                <Ionicons name="close-circle-outline" size={18} color="#94a3b8" />
              </Pressable>
            )}
          </View>

          {/* List */}
          <FlatList
            data={filtered}
            keyExtractor={(item) => String(item.numero)}
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 20 }}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => {
              const isSelected = item.numero === value;
              return (
                <Pressable
                  onPress={() => handleSelect(item)}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    paddingVertical: 14,
                    paddingHorizontal: 16,
                    backgroundColor: "#ffffff",
                    borderRadius: 12,
                    marginBottom: 6,
                    borderWidth: 1.5,
                    borderColor: isSelected ? "#1e3a8a" : "#f1f5f9",
                    gap: 12,
                  }}
                >
                  <Text style={{ flex: 1, fontSize: 15, color: "#0f172a" }}>{item.nombre}</Text>
                  {isSelected && (
                    <Ionicons name="checkmark-circle" size={20} color="#1e3a8a" />
                  )}
                </Pressable>
              );
            }}
            ListEmptyComponent={
              <View style={{ alignItems: "center", paddingTop: 40 }}>
                <Text style={{ color: "#94a3b8", fontSize: 14 }}>Sin resultados</Text>
              </View>
            }
          />
        </View>
      </Modal>
    </>
  );
}
