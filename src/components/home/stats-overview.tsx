import type { HomeStatistics } from "@/database/stats";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";

export function StatsOverview({ statistics }: { statistics: HomeStatistics }) {
    const router = useRouter();

    return (
        <View className="mb-7">
            <Text className="mb-3 text-lg font-bold text-gray-900 dark:text-white">
                Tvoj pregled
            </Text>

            <View className="flex-row gap-3">
                <Pressable
                    onPress={() => router.push("/plans")}
                    className="flex-1 rounded-2xl border border-gray-100 bg-white p-4 active:opacity-70 dark:border-[#302B3B] dark:bg-[#1C1A24]"
                >
                    <View className="h-10 w-10 items-center justify-center rounded-xl bg-violet-100 dark:bg-violet-950">
                        <Ionicons
                            name="clipboard-outline"
                            size={21}
                            color="#8B5CF6"
                        />
                    </View>

                    <Text className="mt-4 text-2xl font-bold text-gray-900 dark:text-white">
                        {statistics.plans}
                    </Text>

                    <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        Planovi kupovine
                    </Text>
                </Pressable>

                <Pressable
                    onPress={() => router.push("/receipts")}
                    className="flex-1 rounded-2xl border border-gray-100 bg-white p-4 active:opacity-70 dark:border-[#302B3B] dark:bg-[#1C1A24]"
                >
                    <View className="h-10 w-10 items-center justify-center rounded-xl bg-purple-100 dark:bg-purple-950">
                        <Ionicons
                            name="receipt-outline"
                            size={21}
                            color="#A78BFA"
                        />
                    </View>

                    <Text className="mt-4 text-2xl font-bold text-gray-900 dark:text-white">
                        {statistics.receipts}
                    </Text>

                    <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        Sačuvani računi
                    </Text>
                </Pressable>
            </View>
        </View>
    );
}
