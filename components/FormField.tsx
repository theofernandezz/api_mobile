import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, Text, TextInput, TextInputProps, View } from "react-native";

interface FormFieldProps extends TextInputProps {
  label: string;
  error?: string;
  leftIcon?: keyof typeof Ionicons.glyphMap;
}

export function FormField({ label, error, leftIcon, secureTextEntry, style, ...inputProps }: FormFieldProps) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(secureTextEntry ?? false);

  const borderColor = error ? "#dc2626" : focused ? "#1e3a8a" : "#e2e8f0";
  const iconColor = focused ? "#1e3a8a" : "#94a3b8";

  return (
    <View className="mb-4">
      <Text className="text-slate-600 text-sm font-medium mb-1.5">{label}</Text>
      <View
        className="flex-row items-center bg-white rounded-xl overflow-hidden"
        style={{ borderWidth: 1.5, borderColor }}
      >
        {leftIcon && (
          <View style={{ paddingLeft: 14, paddingRight: 10, justifyContent: "center" }}>
            <Ionicons name={leftIcon} size={20} color={iconColor} />
          </View>
        )}
        <TextInput
          className="flex-1 text-base text-slate-900"
          style={[{ paddingVertical: 14, paddingLeft: leftIcon ? 0 : 14, paddingRight: secureTextEntry ? 0 : 14 }, style]}
          placeholderTextColor="#cbd5e1"
          autoCapitalize="none"
          secureTextEntry={hidden}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          {...inputProps}
        />
        {secureTextEntry && (
          <Pressable onPress={() => setHidden((h) => !h)} style={{ paddingHorizontal: 14, paddingVertical: 14 }}>
            <Ionicons name={hidden ? "eye-off-outline" : "eye-outline"} size={20} color="#94a3b8" />
          </Pressable>
        )}
      </View>
      {error ? (
        <Text className="text-red-500 text-xs mt-1.5">{error}</Text>
      ) : null}
    </View>
  );
}
