import { CameraView, useCameraPermissions } from "expo-camera";
import { useRef } from "react";
import {
  ActivityIndicator,
  Dimensions,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

// ISO 7810 ID-1 ratio: 85.6mm × 54mm
const CARD_WIDTH = SCREEN_WIDTH * 0.84;
const CARD_HEIGHT = CARD_WIDTH / (85.6 / 54);
const BRACKET = 22;
const BRACKET_T = 3;

type Props = {
  lado: "frontal" | "dorso";
  onCapture: (base64: string) => void;
  onClose: () => void;
};

export function DniCamera({ lado, onCapture, onClose }: Props) {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);

  const handleCapture = async () => {
    const photo = await cameraRef.current?.takePictureAsync({
      quality: 0.45,
      base64: true,
      exif: false,
    });
    if (photo?.base64) onCapture(photo.base64);
  };

  if (!permission) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text style={styles.permTitle}>Permiso de cámara</Text>
        <Text style={styles.permDesc}>
          Necesitamos acceso a la cámara para fotografiar tu DNI.
        </Text>
        <Pressable style={styles.permBtn} onPress={requestPermission}>
          <Text style={styles.permBtnText}>Permitir cámara</Text>
        </Pressable>
      </View>
    );
  }

  const label = lado === "frontal" ? "Frente del DNI" : "Dorso del DNI";
  const hint =
    lado === "frontal"
      ? "Encuadrá la parte frontal (foto y datos personales)"
      : "Encuadrá la parte trasera (código de barras y domicilio)";

  return (
    <View style={StyleSheet.absoluteFill}>
      <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="back" />

      {/* Overlay */}
      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
        {/* Top dark band */}
        <View style={[styles.dark, { flex: 1 }]} />

        {/* Middle row */}
        <View style={{ flexDirection: "row", height: CARD_HEIGHT }}>
          <View style={[styles.dark, { flex: 1 }]} />

          {/* Transparent card window */}
          <View style={{ width: CARD_WIDTH }}>
            {/* Corner brackets */}
            <View style={[styles.bracket, { top: 0, left: 0, borderTopWidth: BRACKET_T, borderLeftWidth: BRACKET_T }]} />
            <View style={[styles.bracket, { top: 0, right: 0, borderTopWidth: BRACKET_T, borderRightWidth: BRACKET_T }]} />
            <View style={[styles.bracket, { bottom: 0, left: 0, borderBottomWidth: BRACKET_T, borderLeftWidth: BRACKET_T }]} />
            <View style={[styles.bracket, { bottom: 0, right: 0, borderBottomWidth: BRACKET_T, borderRightWidth: BRACKET_T }]} />
          </View>

          <View style={[styles.dark, { flex: 1 }]} />
        </View>

        {/* Bottom dark band with UI */}
        <View style={[styles.dark, { flex: 2, alignItems: "center", paddingTop: 20, paddingHorizontal: 24 }]}>
          <Text style={styles.sideLabel}>{label}</Text>
          <Text style={styles.hint}>{hint}</Text>

          {/* Capture button */}
          <Pressable style={styles.captureBtn} onPress={handleCapture}>
            <View style={styles.captureBtnInner} />
          </Pressable>
        </View>
      </View>

      {/* Close button */}
      <Pressable style={styles.closeBtn} onPress={onClose}>
        <Text style={styles.closeBtnText}>✕</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    backgroundColor: "#0f172a",
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
  },
  permTitle: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 12,
    textAlign: "center",
  },
  permDesc: {
    color: "#94a3b8",
    fontSize: 15,
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 28,
  },
  permBtn: {
    backgroundColor: "#2563eb",
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 12,
  },
  permBtnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  dark: { backgroundColor: "rgba(0,0,0,0.62)" },
  bracket: {
    position: "absolute",
    width: BRACKET,
    height: BRACKET,
    borderColor: "#ffffff",
  },
  sideLabel: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 6,
    textAlign: "center",
  },
  hint: {
    color: "#cbd5e1",
    fontSize: 13,
    textAlign: "center",
    lineHeight: 18,
    marginBottom: 24,
  },
  captureBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 4,
    borderColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  captureBtnInner: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#fff",
  },
  closeBtn: {
    position: "absolute",
    top: 52,
    left: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
  },
  closeBtnText: { color: "#fff", fontSize: 16, fontWeight: "700" },
});
