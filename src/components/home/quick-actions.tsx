import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";

export function QuickActions() {
    const router = useRouter();

    return (
        <View className="mb-7">
            <Text className="mb-3 text-lg font-bold text-gray-900 dark:text-white">
                Brze akcije
            </Text>

            <Pressable
                onPress={() => router.push("/create-plan")}
                className="mb-3 flex-row items-center rounded-2xl border border-gray-100 bg-white p-4 dark:border-[#302B3B] dark:bg-[#1C1A24]"
            >
                <View className="h-12 w-12 items-center justify-center rounded-xl bg-violet-100 dark:bg-violet-950">
                    <Ionicons name="add" size={27} color="#8B5CF6" />
                </View>

                <View className="ml-4 flex-1">
                    <Text className="font-bold text-gray-900 dark:text-white">
                        Novi plan kupovine
                    </Text>

                    <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        Dodaj proizvode i količine.
                    </Text>
                </View>

                <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
            </Pressable>

            <Pressable
                onPress={() => router.push("/create-receipt")}
                className="flex-row items-center rounded-2xl border border-gray-100 bg-white p-4 dark:border-[#302B3B] dark:bg-[#1C1A24]"
            >
                <View className="h-12 w-12 items-center justify-center rounded-xl bg-purple-100 dark:bg-purple-950">
                    <Ionicons
                        name="receipt-outline"
                        size={23}
                        color="#A78BFA"
                    />
                </View>

                <View className="ml-4 flex-1">
                    <Text className="font-bold text-gray-900 dark:text-white">
                        Unesi novi račun
                    </Text>

                    <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        Evidentiraj proizvode i cene.
                    </Text>
                </View>

                <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
            </Pressable>
        </View>
    );
}
