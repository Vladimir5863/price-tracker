import { useAppTheme, type ThemeMode } from "@/theme/theme-provider";
import { Ionicons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";

const THEME_OPTIONS: {
    value: ThemeMode;
    label: string;
    description: string;
    icon: keyof typeof Ionicons.glyphMap;
}[] = [
    {
        value: "light",
        label: "Svetla",
        description: "Uvek koristi svetlu temu.",
        icon: "sunny-outline",
    },
    {
        value: "dark",
        label: "Tamna",
        description: "Uvek koristi tamnu temu.",
        icon: "moon-outline",
    },
    {
        value: "system",
        label: "Automatski",
        description: "Prati podešavanje telefona.",
        icon: "phone-portrait-outline",
    },
];

export function ThemeSelector() {
    const { theme, setTheme } = useAppTheme();

    return (
        <View className="gap-2">
            {THEME_OPTIONS.map((option) => {
                const selected = theme === option.value;

                return (
                    <Pressable
                        key={option.value}
                        onPress={() => void setTheme(option.value)}
                        className={`flex-row items-center rounded-2xl border p-4 ${
                            selected
                                ? "border-violet-300 bg-violet-50 dark:border-violet-500 dark:bg-violet-950"
                                : "border-gray-100 bg-white dark:border-gray-700 dark:bg-gray-800"
                        }`}
                    >
                        <View
                            className={`mr-3 h-11 w-11 items-center justify-center rounded-xl ${
                                selected
                                    ? "bg-violet-200 dark:bg-violet-900"
                                    : "bg-gray-100 dark:bg-gray-700"
                            }`}
                        >
                            <Ionicons
                                name={option.icon}
                                size={22}
                                color={selected ? "#8B5CF6" : "#9CA3AF"}
                            />
                        </View>

                        <View className="flex-1">
                            <Text
                                className={`font-bold ${
                                    selected
                                        ? "text-violet-800 dark:text-violet-200"
                                        : "text-[#241B35] dark:text-gray-100"
                                }`}
                            >
                                {option.label}
                            </Text>

                            <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                {option.description}
                            </Text>
                        </View>

                        <Ionicons
                            name={
                                selected
                                    ? "radio-button-on"
                                    : "radio-button-off"
                            }
                            size={22}
                            color={selected ? "#8B5CF6" : "#9CA3AF"}
                        />
                    </Pressable>
                );
            })}
        </View>
    );
}
