import { Redirect, Stack } from "expo-router";
import { useAuthStore } from "@/src/store/auth";

export default function AuthLayout() {
  const token = useAuthStore((s) => s.token);
  if (token) return <Redirect href="/(app)" />;
  return <Stack screenOptions={{ headerShown: false }} />;
}
