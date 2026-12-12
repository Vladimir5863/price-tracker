import { Ionicons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";

export function ExportRow({
    title,
    subtitle,
    onPress,
    disabled,
}: {
    title: string;
    subtitle: string;
    onPress: () => void;
    disabled: boolean;
}) {
    return (
        <Pressable
            onPress={onPress}
            disabled={disabled}
            className="mb-2 flex-row items-center justify-between rounded-2xl border border-gray-100 bg-white p-4 dark:border-gray-700 dark:bg-gray-800"
        >
            <View className="mr-3 flex-1">
                <Text className="font-semibold text-[#241B35] dark:text-gray-100">
                    {title}
                </Text>

                <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {subtitle}
                </Text>
            </View>

            <View className="h-10 w-10 items-center justify-center rounded-full bg-violet-100 dark:bg-violet-950">
                <Ionicons name="share-outline" size={21} color="#A78BFA" />
            </View>
        </Pressable>
    );
}
