import { Pressable, Text, View } from "react-native";

interface Props {
  onRetry: () => void;
}

export function OfflineBanner({ onRetry }: Props) {
  return (
    <View className="bg-yellow-400 px-4 py-3 flex-row items-center justify-between">
      <Text className="text-yellow-900 font-medium flex-1 mr-3">
        Sin conexión a internet
      </Text>
      <Pressable
        onPress={onRetry}
        className="bg-yellow-600 px-3 py-1 rounded-lg"
      >
        <Text className="text-white text-sm font-bold">Reintentar</Text>
      </Pressable>
    </View>
  );
}
