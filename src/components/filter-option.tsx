import { Pressable, Text, View } from "react-native";

export function FilterOption({
    label,
    checked,
    onPress,
}: {
    label: string;
    checked: boolean;
    onPress: () => void;
}) {
    return (
        <Pressable
            onPress={onPress}
            accessibilityRole="checkbox"
            accessibilityState={{ checked }}
            className={`min-h-[76px] flex-1 items-center justify-center rounded-2xl border px-2 py-3 ${
                checked
                    ? "border-violet-300 bg-violet-50 dark:border-violet-700 dark:bg-violet-950"
                    : "border-gray-200 bg-gray-50 dark:border-[#393442] dark:bg-[#25222D]"
            }`}
        >
            <View
                className={`mb-2 h-7 w-7 items-center justify-center rounded-full ${
                    checked ? "bg-violet-600" : "bg-gray-200 dark:bg-[#494352]"
                }`}
            >
                <Text className="text-sm font-bold text-white">
                    {checked ? "✓" : ""}
                </Text>
            </View>

            <Text
                className={`text-sm font-bold ${
                    checked
                        ? "text-violet-800 dark:text-violet-200"
                        : "text-gray-600 dark:text-gray-300"
                }`}
            >
                {label}
            </Text>
        </Pressable>
    );
}
