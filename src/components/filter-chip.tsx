import { Pressable, Text } from "react-native";

export function FilterChip({
    label,
    selected,
    onPress,
}: {
    label: string;
    selected: boolean;
    onPress: () => void;
}) {
    return (
        <Pressable
            onPress={onPress}
            className={`min-h-11 flex-1 items-center justify-center rounded-xl border px-2 py-3 ${
                selected
                    ? "border-violet-300 bg-violet-50 dark:border-violet-500 dark:bg-violet-950"
                    : "border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800"
            }`}
        >
            <Text
                className={`text-xs font-bold ${
                    selected
                        ? "text-violet-700 dark:text-violet-300"
                        : "text-gray-500 dark:text-gray-400"
                }`}
            >
                {label}
            </Text>
        </Pressable>
    );
}
