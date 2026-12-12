import { Ionicons } from "@expo/vector-icons";
import { Pressable, TextInput, View } from "react-native";

export function SearchInput({
    value,
    onChangeText,
    placeholder,
}: {
    value: string;
    onChangeText: (value: string) => void;
    placeholder: string;
}) {
    return (
        <View className="mb-3 flex-row items-center rounded-xl border border-gray-200 bg-white px-3 dark:border-gray-700 dark:bg-gray-800">
            <Ionicons name="search-outline" size={19} color="#9CA3AF" />

            <TextInput
                value={value}
                onChangeText={onChangeText}
                placeholder={placeholder}
                placeholderTextColor="#9CA3AF"
                className="min-h-12 flex-1 px-3 text-sm text-gray-900 dark:text-gray-100"
                autoCapitalize="none"
                returnKeyType="search"
            />

            {value.length > 0 && (
                <Pressable onPress={() => onChangeText("")} hitSlop={10}>
                    <Ionicons name="close-circle" size={19} color="#9CA3AF" />
                </Pressable>
            )}
        </View>
    );
}
