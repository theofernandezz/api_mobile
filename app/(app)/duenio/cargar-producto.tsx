import { FormField } from "@/components/FormField";
import { OfflineBanner } from "@/components/OfflineBanner";
import { duenioApi } from "@/src/api/duenio";
import { ApiError } from "@/src/api/client";
import { CATEGORIAS, datosPiezaSchema } from "@/src/schemas/duenio";
import { useAuthStore } from "@/src/store/auth";
import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as ImagePicker from "expo-image-picker";
import { router, Stack } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const MIN_FOTOS = 4;
const MAX_FOTOS = 5;

const CATEGORIA_CONFIG: Record<
  (typeof CATEGORIAS)[number],
  { label: string; icon: React.ComponentProps<typeof Ionicons>["name"] }
> = {
  relojes: { label: "Relojes", icon: "time-outline" },
  arte: { label: "Arte", icon: "color-palette-outline" },
  joyas: { label: "Joyas", icon: "diamond-outline" },
  otros: { label: "Otros", icon: "cube-outline" },
};

type Documento = { base64: string; nombre: string };

export default function CargarProductoScreen() {
  const token = useAuthStore((s) => s.token);
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [isOffline, setIsOffline] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [categoria, setCategoria] = useState<(typeof CATEGORIAS)[number] | null>(null);
  const [titulo, setTitulo] = useState("");
  const [descripcionCompleta, setDescripcionCompleta] = useState("");
  const [procedencia, setProcedencia] = useState("");
  const [valorEstimado, setValorEstimado] = useState("");
  const [step2Errors, setStep2Errors] = useState<Record<string, string>>({});

  const [fotos, setFotos] = useState<string[]>([]);
  const [documento, setDocumento] = useState<Documento | null>(null);

  const mutation = useMutation({
    mutationFn: () =>
      duenioApi.cargarProducto(
        {
          titulo,
          categoria: categoria!,
          descripcionCompleta,
          procedencia: procedencia || undefined,
          valor_estimado: valorEstimado ? Number(valorEstimado) : undefined,
          fotos,
          documento: documento?.base64,
        },
        token!
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["mis-productos"] });
      router.replace("/(app)/duenio/mis-productos");
    },
    onError: (err) => {
      if (!(err instanceof ApiError)) return;
      if (err.status === 0) {
        setIsOffline(true);
        return;
      }
      setFormError(err.message);
    },
  });

  const irAStep2 = () => {
    if (!categoria) return;
    setStep(2);
  };

  const irAStep3 = () => {
    const result = datosPiezaSchema.safeParse({
      titulo,
      descripcionCompleta,
      procedencia: procedencia || undefined,
      valorEstimado: valorEstimado || undefined,
    });
    if (!result.success) {
      const errors: Record<string, string> = {};
      for (const issue of result.error.issues) {
        errors[issue.path[0] as string] = issue.message;
      }
      setStep2Errors(errors);
      return;
    }
    setStep2Errors({});
    setStep(3);
  };

  const volver = () => {
    if (step === 1) {
      router.back();
    } else {
      setStep((s) => (s - 1) as 1 | 2 | 3);
    }
  };

  const agregarFotoDeCamara = async () => {
    const permiso = await ImagePicker.requestCameraPermissionsAsync();
    if (!permiso.granted) {
      Alert.alert("Permiso requerido", "Necesitamos acceso a la cámara para sacar la foto.");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ base64: true, quality: 0.6 });
    if (!result.canceled && result.assets[0].base64) {
      setFotos((f) => [...f, result.assets[0].base64!].slice(0, MAX_FOTOS));
    }
  };

  const agregarFotoDeGaleria = async () => {
    const permiso = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permiso.granted) {
      Alert.alert("Permiso requerido", "Necesitamos acceso a tus fotos para adjuntarlas.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      base64: true,
      quality: 0.6,
      allowsMultipleSelection: true,
      selectionLimit: MAX_FOTOS - fotos.length,
    });
    if (!result.canceled) {
      const nuevas = result.assets.map((a) => a.base64).filter((b): b is string => !!b);
      setFotos((f) => [...f, ...nuevas].slice(0, MAX_FOTOS));
    }
  };

  const elegirFuenteFoto = () => {
    if (fotos.length >= MAX_FOTOS) return;
    Alert.alert("Agregar foto", "¿De dónde querés agregar la imagen?", [
      { text: "Tomar foto", onPress: agregarFotoDeCamara },
      { text: "Elegir de galería", onPress: agregarFotoDeGaleria },
      { text: "Cancelar", style: "cancel" },
    ]);
  };

  const quitarFoto = (index: number) => {
    setFotos((f) => f.filter((_, i) => i !== index));
  };

  const agregarDocumento = async () => {
    const result = await DocumentPicker.getDocumentAsync({ type: ["application/pdf", "image/*"] });
    if (result.canceled) return;
    const asset = result.assets[0];
    const base64 = await FileSystem.readAsStringAsync(asset.uri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    setDocumento({ base64, nombre: asset.name });
  };

  const onFinalizar = () => {
    setIsOffline(false);
    setFormError(null);
    mutation.mutate();
  };

  const fotosValidas = fotos.length >= MIN_FOTOS;

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={{ flex: 1, backgroundColor: "#f5f7ff" }}>
        {isOffline && (
          <OfflineBanner onRetry={() => { setIsOffline(false); mutation.mutate(); }} />
        )}

        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
            showsVerticalScrollIndicator={false}
          >
            {/* Header */}
            <View style={{ paddingTop: insets.top + 20, marginBottom: 24 }}>
              <Pressable onPress={volver} style={{ alignSelf: "flex-start", marginBottom: 24, padding: 4 }}>
                <Ionicons name="arrow-back-outline" size={22} color="#64748b" />
              </Pressable>
              <Text
                style={{
                  color: "#94a3b8",
                  fontSize: 10,
                  fontWeight: "700",
                  letterSpacing: 1.2,
                  textTransform: "uppercase",
                  marginBottom: 6,
                }}
              >
                Paso {step} de 3
              </Text>
              <Text style={{ color: "#0f172a", fontSize: 26, fontWeight: "700", marginBottom: 6 }}>
                {step === 1 ? "Consignar pieza" : step === 2 ? "Datos de la pieza" : "Fotos y certificado"}
              </Text>
              <Text style={{ color: "#64748b", fontSize: 14 }}>
                {step === 1
                  ? "Seleccioná la categoría de tu artículo para iniciar la evaluación."
                  : step === 2
                  ? "Detallá los atributos del bien para nuestra evaluación."
                  : "Subí fotos claras para una evaluación precisa."}
              </Text>
            </View>

            {step === 1 && (
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
                {CATEGORIAS.map((cat) => {
                  const cfg = CATEGORIA_CONFIG[cat];
                  const seleccionada = categoria === cat;
                  return (
                    <Pressable
                      key={cat}
                      onPress={() => setCategoria(cat)}
                      style={{
                        width: "47%",
                        backgroundColor: seleccionada ? "#1e3a8a" : "#ffffff",
                        borderRadius: 16,
                        paddingVertical: 24,
                        alignItems: "center",
                        gap: 10,
                        shadowColor: "#0f172a",
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.05,
                        shadowRadius: 8,
                        elevation: 2,
                      }}
                    >
                      <Ionicons name={cfg.icon} size={28} color={seleccionada ? "#ffffff" : "#1e3a8a"} />
                      <Text
                        style={{
                          color: seleccionada ? "#ffffff" : "#0f172a",
                          fontWeight: "700",
                          fontSize: 14,
                        }}
                      >
                        {cfg.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}

            {step === 2 && (
              <View
                style={{
                  backgroundColor: "#ffffff",
                  borderRadius: 16,
                  padding: 20,
                  marginBottom: 16,
                  shadowColor: "#0f172a",
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.05,
                  shadowRadius: 12,
                  elevation: 2,
                }}
              >
                <FormField
                  label="Título de la pieza"
                  leftIcon="pricetag-outline"
                  placeholder="Ej. Reloj Patek Philippe Nautilus"
                  value={titulo}
                  onChangeText={setTitulo}
                  error={step2Errors.titulo}
                />
                <FormField
                  label="Descripción detallada"
                  leftIcon="document-text-outline"
                  placeholder="Materiales, dimensiones, estado de conservación, etc."
                  value={descripcionCompleta}
                  onChangeText={setDescripcionCompleta}
                  multiline
                  numberOfLines={4}
                  error={step2Errors.descripcionCompleta}
                />
                <FormField
                  label="Procedencia / historia (opcional)"
                  leftIcon="time-outline"
                  placeholder="Origen documentado, dueños anteriores, certificados."
                  value={procedencia}
                  onChangeText={setProcedencia}
                  multiline
                  numberOfLines={3}
                  error={step2Errors.procedencia}
                />
                <FormField
                  label="Valor estimado en USD (opcional)"
                  leftIcon="cash-outline"
                  placeholder="0.00"
                  keyboardType="numeric"
                  value={valorEstimado}
                  onChangeText={(t) => setValorEstimado(t.replace(/[^0-9.]/g, ""))}
                  error={step2Errors.valorEstimado}
                />
              </View>
            )}

            {step === 3 && (
              <>
                <View
                  style={{
                    backgroundColor: "#ffffff",
                    borderRadius: 16,
                    padding: 20,
                    marginBottom: 16,
                    shadowColor: "#0f172a",
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.05,
                    shadowRadius: 12,
                    elevation: 2,
                  }}
                >
                  <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 14 }}>
                    <Text style={{ color: "#0f172a", fontSize: 14, fontWeight: "700" }}>
                      Galería del artículo
                    </Text>
                    <Text style={{ color: "#dc2626", fontSize: 10, fontWeight: "700" }}>REQUERIDO</Text>
                  </View>

                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
                    {fotos.map((foto, idx) => (
                      <View key={idx} style={{ width: 80, height: 80 }}>
                        <Image
                          source={{ uri: `data:image/jpeg;base64,${foto}` }}
                          style={{ width: 80, height: 80, borderRadius: 10 }}
                        />
                        <Pressable
                          onPress={() => quitarFoto(idx)}
                          style={{
                            position: "absolute",
                            top: -6,
                            right: -6,
                            backgroundColor: "#dc2626",
                            borderRadius: 10,
                            width: 20,
                            height: 20,
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <Ionicons name="close" size={12} color="#ffffff" />
                        </Pressable>
                      </View>
                    ))}
                    {fotos.length < MAX_FOTOS && (
                      <Pressable
                        onPress={elegirFuenteFoto}
                        style={{
                          width: 80,
                          height: 80,
                          borderRadius: 10,
                          borderWidth: 1.5,
                          borderStyle: "dashed",
                          borderColor: "#cbd5e1",
                          alignItems: "center",
                          justifyContent: "center",
                          backgroundColor: "#f8faff",
                        }}
                      >
                        <Ionicons name="camera-outline" size={22} color="#94a3b8" />
                      </Pressable>
                    )}
                  </View>
                  <Text style={{ color: "#94a3b8", fontSize: 12, marginTop: 10 }}>
                    Subí al menos {MIN_FOTOS} fotos de alta resolución ({fotos.length}/{MAX_FOTOS})
                  </Text>
                </View>

                <View
                  style={{
                    backgroundColor: "#ffffff",
                    borderRadius: 16,
                    padding: 20,
                    marginBottom: 16,
                    shadowColor: "#0f172a",
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.05,
                    shadowRadius: 12,
                    elevation: 2,
                  }}
                >
                  <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 14 }}>
                    <Text style={{ color: "#0f172a", fontSize: 14, fontWeight: "700" }}>Documentación</Text>
                    <Text style={{ color: "#94a3b8", fontSize: 10, fontWeight: "700" }}>OPCIONAL</Text>
                  </View>

                  {documento ? (
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 8,
                        backgroundColor: "#f0f9ff",
                        borderRadius: 10,
                        padding: 12,
                      }}
                    >
                      <Ionicons name="document-attach-outline" size={18} color="#0369a1" />
                      <Text style={{ color: "#0369a1", fontSize: 13, flex: 1 }} numberOfLines={1}>
                        {documento.nombre}
                      </Text>
                      <Pressable onPress={() => setDocumento(null)}>
                        <Ionicons name="close-circle" size={18} color="#94a3b8" />
                      </Pressable>
                    </View>
                  ) : (
                    <Pressable
                      onPress={agregarDocumento}
                      style={{
                        borderWidth: 1.5,
                        borderStyle: "dashed",
                        borderColor: "#cbd5e1",
                        borderRadius: 10,
                        padding: 14,
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 8,
                      }}
                    >
                      <Ionicons name="add-circle-outline" size={18} color="#1e3a8a" />
                      <Text style={{ color: "#1e3a8a", fontSize: 13, fontWeight: "600" }}>
                        Añadir documento
                      </Text>
                    </Pressable>
                  )}
                  <Text style={{ color: "#94a3b8", fontSize: 11, marginTop: 8 }}>
                    Certificados de autenticidad (PDF o imagen)
                  </Text>
                </View>

                <View
                  style={{
                    backgroundColor: "#f0f9ff",
                    borderRadius: 10,
                    padding: 12,
                    flexDirection: "row",
                    alignItems: "flex-start",
                    gap: 8,
                    marginBottom: 16,
                  }}
                >
                  <Ionicons name="information-circle-outline" size={16} color="#0369a1" style={{ marginTop: 1 }} />
                  <Text style={{ color: "#0369a1", fontSize: 12, flex: 1, lineHeight: 18 }}>
                    Nuestro equipo revisará tu solicitud en un plazo de 48 horas.
                  </Text>
                </View>
              </>
            )}

            {formError ? (
              <View
                style={{
                  backgroundColor: "#fef2f2",
                  borderWidth: 1,
                  borderColor: "#fecaca",
                  borderRadius: 10,
                  paddingVertical: 10,
                  paddingHorizontal: 12,
                  marginBottom: 16,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <Ionicons name="alert-circle-outline" size={16} color="#dc2626" />
                <Text style={{ color: "#dc2626", fontSize: 13, flex: 1 }}>{formError}</Text>
              </View>
            ) : null}

            <Pressable
              onPress={step === 1 ? irAStep2 : step === 2 ? irAStep3 : onFinalizar}
              disabled={
                (step === 1 && !categoria) ||
                (step === 3 && (!fotosValidas || mutation.isPending))
              }
              style={{
                backgroundColor:
                  (step === 1 && !categoria) || (step === 3 && !fotosValidas)
                    ? "#e2e8f0"
                    : "#1e3a8a",
                borderRadius: 16,
                paddingVertical: 16,
                alignItems: "center",
                opacity: mutation.isPending ? 0.7 : 1,
              }}
            >
              {mutation.isPending ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text
                  style={{
                    color:
                      (step === 1 && !categoria) || (step === 3 && !fotosValidas)
                        ? "#94a3b8"
                        : "#ffffff",
                    fontSize: 16,
                    fontWeight: "700",
                  }}
                >
                  {step === 3 ? "Finalizar solicitud" : "Continuar"}
                </Text>
              )}
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </>
  );
}
