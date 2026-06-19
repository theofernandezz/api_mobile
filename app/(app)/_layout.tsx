import { Redirect, Stack } from "expo-router";
import { useAuthStore } from "@/src/store/auth";

export default function AppLayout() {
  const token = useAuthStore((s) => s.token);
  if (!token) return <Redirect href="/(auth)/login" />;
  return (
    <Stack
      screenOptions={{
        headerBackButtonDisplayMode: "minimal",
      }}
    />
  );
}
