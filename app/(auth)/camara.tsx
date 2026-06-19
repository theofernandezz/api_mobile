import { DniCamera } from "@/components/DniCamera";
import { useAuthStore } from "@/src/store/auth";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";

export default function CamaraScreen() {
  const router = useRouter();
  const { lado } = useLocalSearchParams<{ lado: "frontal" | "dorso" }>();
  const setDniPhoto = useAuthStore((s) => s.setDniPhoto);

  const side = lado === "dorso" ? "dorso" : "frontal";

  const handleCapture = (base64: string) => {
    setDniPhoto(side, base64);
    router.back();
  };

  return (
    <>
      <StatusBar style="light" />
      <DniCamera lado={side} onCapture={handleCapture} onClose={() => router.back()} />
    </>
  );
}
