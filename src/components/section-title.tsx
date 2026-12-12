import { Text, View } from "react-native";

export function SectionTitle({
    title,
    subtitle,
}: {
    title: string;
    subtitle?: string;
}) {
    return (
        <View className="mb-3">
            <Text className="text-lg font-bold text-[#241B35] dark:text-gray-100">
                {title}
            </Text>

            {subtitle ? (
                <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    {subtitle}
                </Text>
            ) : null}
        </View>
    );
}
