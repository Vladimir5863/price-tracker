import { Ionicons } from "@expo/vector-icons";
import type { Activity } from "@/database/stats";
import { formatDate } from "@/utils/format";
import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";

export function RecentActivities({ activities }: { activities: Activity[] }) {
    const router = useRouter();

    return (
        <View>
            <View className="mb-3 flex-row items-center justify-between">
                <Text className="text-lg font-bold text-gray-900 dark:text-white">
                    Poslednje aktivnosti
                </Text>

                <Text className="text-xs font-medium text-gray-400 dark:text-gray-500">
                    Poslednjih 5
                </Text>
            </View>

            {activities.length === 0 ? (
                <View className="items-center rounded-2xl border border-gray-100 bg-white px-6 py-8 dark:border-[#302B3B] dark:bg-[#1C1A24]">
                    <View className="h-14 w-14 items-center justify-center rounded-full bg-violet-50 dark:bg-violet-950">
                        <Ionicons
                            name="time-outline"
                            size={27}
                            color="#8B5CF6"
                        />
                    </View>

                    <Text className="mt-4 font-semibold text-gray-900 dark:text-white">
                        Još nema aktivnosti
                    </Text>

                    <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
                        Kada napraviš plan ili sačuvaš račun, pojaviće se ovde.
                    </Text>
                </View>
            ) : (
                <View className="rounded-2xl border border-gray-100 bg-white px-4 dark:border-[#302B3B] dark:bg-[#1C1A24]">
                    {activities.map((activity, index) => (
                        <Pressable
                            key={`${activity.type}-${activity.id}`}
                            onPress={() =>
                                router.push(
                                    activity.type === "plan"
                                        ? `/plan-details?id=${activity.id}`
                                        : `/receipt-details?id=${activity.id}`,
                                )
                            }
                            className={`flex-row items-center py-4 ${
                                index !== activities.length - 1
                                    ? "border-b border-gray-100 dark:border-[#302B3B]"
                                    : ""
                            }`}
                        >
                            <View className="h-11 w-11 items-center justify-center rounded-xl bg-violet-50 dark:bg-violet-950">
                                <Ionicons
                                    name={
                                        activity.type === "plan"
                                            ? "clipboard-outline"
                                            : "receipt-outline"
                                    }
                                    size={22}
                                    color="#8B5CF6"
                                />
                            </View>

                            <View className="ml-3 flex-1">
                                <Text className="text-sm font-bold text-gray-900 dark:text-white">
                                    {activity.title}
                                </Text>

                                <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                    {activity.subtitle} ·{" "}
                                    {formatDate(activity.date)}
                                </Text>
                            </View>

                            <Ionicons
                                name="chevron-forward"
                                size={18}
                                color="#9CA3AF"
                            />
                        </Pressable>
                    ))}
                </View>
            )}
        </View>
    );
}
