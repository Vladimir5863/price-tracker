import { PeriodPicker, type Period } from "@/components/period-picker";
import { MONTHS } from "@/constants/months";
import {
    getHomeData,
    type Activity,
    type HomeStatistics,
    type SpendingRecord,
} from "@/database/stats";
import { formatDate, formatPrice, parseReceiptDate } from "@/utils/format";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function HomeScreen() {
    const router = useRouter();
    const db = useSQLiteContext();

    const [period, setPeriod] = useState<Period>("month");
    const [selectedDate, setSelectedDate] = useState(() => new Date());

    const [spendingRecords, setSpendingRecords] = useState<SpendingRecord[]>(
        [],
    );

    const [activities, setActivities] = useState<Activity[]>([]);

    const [statistics, setStatistics] = useState<HomeStatistics>({
        plans: 0,
        receipts: 0,
    });

    const [calendarVisible, setCalendarVisible] = useState(false);

    const now = new Date();

    const isCurrentPeriod =
        period === "month"
            ? selectedDate.getFullYear() === now.getFullYear() &&
              selectedDate.getMonth() === now.getMonth()
            : selectedDate.getFullYear() === now.getFullYear();

    const changePeriod = (direction: -1 | 1) => {
        setSelectedDate((current) => {
            const next = new Date(current.getFullYear(), current.getMonth(), 1);

            if (period === "month") {
                next.setMonth(next.getMonth() + direction);
            } else {
                next.setFullYear(next.getFullYear() + direction);
            }

            const today = new Date();

            if (
                next.getFullYear() > today.getFullYear() ||
                (period === "month" &&
                    next.getFullYear() === today.getFullYear() &&
                    next.getMonth() > today.getMonth())
            ) {
                return current;
            }

            return next;
        });
    };

    const openCalendar = () => setCalendarVisible(true);

    const spending = useMemo(() => {
        return spendingRecords.reduce((sum, record) => {
            const date = parseReceiptDate(record.receipt_date);

            if (!date) return sum;

            const matchesPeriod =
                period === "month"
                    ? date.getMonth() === selectedDate.getMonth() &&
                      date.getFullYear() === selectedDate.getFullYear()
                    : date.getFullYear() === selectedDate.getFullYear();

            return matchesPeriod ? sum + Number(record.total) : sum;
        }, 0);
    }, [spendingRecords, period, selectedDate]);

    const periodLabel =
        period === "month"
            ? `${MONTHS[selectedDate.getMonth()]} ${selectedDate.getFullYear()}`
            : selectedDate.getFullYear().toString();

    useFocusEffect(
        useCallback(() => {
            let active = true;

            async function loadDashboard() {
                try {
                    const data = await getHomeData(db);

                    if (!active) return;

                    setSpendingRecords(data.records);
                    setActivities(data.activities);
                    setStatistics(data.statistics);
                } catch (error) {
                    console.error(
                        "Greška pri učitavanju početne stranice:",
                        error,
                    );
                }
            }

            void loadDashboard();

            return () => {
                active = false;
            };
        }, [db]),
    );

    return (
        <SafeAreaView
            className="flex-1 bg-[#F8F7FC] dark:bg-[#111018]"
            edges={["top"]}
        >
            <ScrollView
                className="flex-1"
                contentContainerClassName="px-5 pb-28 pt-5"
                showsVerticalScrollIndicator={false}
            >
                {/* Header */}
                <View className="mb-7 flex-row items-center justify-between">
                    <View>
                        <Text className="text-sm font-medium text-gray-500 dark:text-gray-400">
                            Dobrodošao!
                        </Text>

                        <Text className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
                            Price Tracker
                        </Text>
                    </View>

                    <View className="h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 dark:bg-violet-950">
                        <Ionicons name="cart" size={24} color="#6D28D9" />
                    </View>
                </View>

                {/* Intro */}
                <View className="mb-7 overflow-hidden rounded-3xl border border-violet-100 bg-[#F0EAFE] p-5 dark:border-violet-900 dark:bg-[#211A35]">
                    <Text className="text-xs font-bold uppercase tracking-widest text-violet-600 dark:text-violet-300">
                        Pametna kupovina
                    </Text>

                    <View className="mt-3 flex-row items-center justify-between">
                        <View className="flex-1 pr-3">
                            <Text className="text-2xl font-bold leading-8 text-gray-900 dark:text-white">
                                Sve na jednom mestu.
                            </Text>

                            <Text className="mt-2 text-sm leading-5 text-gray-600 dark:text-gray-300">
                                Organizuj kupovinu i prati svoje troškove.
                            </Text>
                        </View>

                        <View className="h-16 w-16 items-center justify-center rounded-2xl bg-white dark:bg-[#302747]">
                            <Ionicons
                                name="basket-outline"
                                size={34}
                                color="#6D28D9"
                            />
                        </View>
                    </View>
                </View>

                {/* Spending overview */}
                <View className="mb-7 rounded-3xl border border-violet-100 bg-white p-5 dark:border-[#302B3B] dark:bg-[#1C1A24]">
                    <View className="flex-row items-center justify-between">
                        <View>
                            <Text className="text-sm font-medium text-gray-500 dark:text-gray-400">
                                Ukupno potrošeno
                            </Text>

                            <View className="mt-2 flex-row items-baseline">
                                <Text className="text-3xl font-bold text-gray-900 dark:text-white">
                                    {formatPrice(spending)}
                                </Text>

                                <Text className="ml-2 text-sm font-semibold text-gray-500 dark:text-gray-400">
                                    RSD
                                </Text>
                            </View>
                        </View>

                        <View className="h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 dark:bg-violet-950">
                            <Ionicons
                                name="wallet-outline"
                                size={25}
                                color="#6D28D9"
                            />
                        </View>
                    </View>

                    <View className="my-5 h-px bg-gray-100 dark:bg-[#302B3B]" />

                    {/* Period navigation */}
                    <View className="flex-row items-center justify-between">
                        <Pressable
                            onPress={() => changePeriod(-1)}
                            className="h-10 w-10 items-center justify-center rounded-xl bg-gray-100 dark:bg-[#302B3B]"
                        >
                            <Ionicons
                                name="chevron-back"
                                size={20}
                                color="#9CA3AF"
                            />
                        </Pressable>

                        <Pressable
                            onPress={openCalendar}
                            className="mx-3 flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-violet-50 px-3 py-3 dark:bg-violet-950"
                        >
                            <Ionicons
                                name="calendar-outline"
                                size={18}
                                color="#A78BFA"
                            />

                            <Text className="text-sm font-bold capitalize text-violet-800 dark:text-violet-200">
                                {periodLabel}
                            </Text>

                            <Ionicons
                                name="chevron-down"
                                size={16}
                                color="#A78BFA"
                            />
                        </Pressable>

                        <Pressable
                            onPress={() => changePeriod(1)}
                            disabled={isCurrentPeriod}
                            className="h-10 w-10 items-center justify-center rounded-xl bg-gray-100 disabled:opacity-30 dark:bg-[#302B3B]"
                        >
                            <Ionicons
                                name="chevron-forward"
                                size={20}
                                color="#9CA3AF"
                            />
                        </Pressable>
                    </View>

                    {/* Period tabs */}
                    <View className="mt-4 flex-row rounded-xl bg-gray-100 p-1 dark:bg-[#302B3B]">
                        <Pressable
                            onPress={() => setPeriod("month")}
                            className={`flex-1 flex-row items-center justify-center rounded-lg py-3 ${
                                period === "month"
                                    ? "bg-white dark:bg-[#49405D]"
                                    : ""
                            }`}
                            style={
                                period === "month"
                                    ? {
                                          shadowColor: "#000",
                                          shadowOpacity: 0.06,
                                          shadowRadius: 4,
                                          elevation: 2,
                                      }
                                    : undefined
                            }
                        >
                            <Ionicons
                                name="calendar-outline"
                                size={17}
                                color={
                                    period === "month" ? "#A78BFA" : "#9CA3AF"
                                }
                            />

                            <Text
                                className={`ml-2 text-sm font-bold ${
                                    period === "month"
                                        ? "text-violet-800 dark:text-violet-200"
                                        : "text-gray-500 dark:text-gray-400"
                                }`}
                            >
                                Mesečni
                            </Text>
                        </Pressable>

                        <Pressable
                            onPress={() => setPeriod("year")}
                            className={`flex-1 flex-row items-center justify-center rounded-lg py-3 ${
                                period === "year"
                                    ? "bg-white dark:bg-[#49405D]"
                                    : ""
                            }`}
                            style={
                                period === "year"
                                    ? {
                                          shadowColor: "#000",
                                          shadowOpacity: 0.06,
                                          shadowRadius: 4,
                                          elevation: 2,
                                      }
                                    : undefined
                            }
                        >
                            <Ionicons
                                name="calendar"
                                size={17}
                                color={
                                    period === "year" ? "#A78BFA" : "#9CA3AF"
                                }
                            />

                            <Text
                                className={`ml-2 text-sm font-bold ${
                                    period === "year"
                                        ? "text-violet-800 dark:text-violet-200"
                                        : "text-gray-500 dark:text-gray-400"
                                }`}
                            >
                                Godišnji
                            </Text>
                        </Pressable>
                    </View>

                    <Text className="mt-3 text-center text-xs text-gray-400 dark:text-gray-500">
                        Prikaz samo plaćenih računa
                    </Text>
                </View>

                {/* Statistics */}
                <View className="mb-7">
                    <Text className="mb-3 text-lg font-bold text-gray-900 dark:text-white">
                        Tvoj pregled
                    </Text>

                    <View className="flex-row gap-3">
                        <View className="flex-1 rounded-2xl border border-gray-100 bg-white p-4 dark:border-[#302B3B] dark:bg-[#1C1A24]">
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
                        </View>

                        <View className="flex-1 rounded-2xl border border-gray-100 bg-white p-4 dark:border-[#302B3B] dark:bg-[#1C1A24]">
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
                        </View>
                    </View>
                </View>

                {/* Quick actions */}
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

                        <Ionicons
                            name="chevron-forward"
                            size={20}
                            color="#9CA3AF"
                        />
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

                        <Ionicons
                            name="chevron-forward"
                            size={20}
                            color="#9CA3AF"
                        />
                    </Pressable>
                </View>

                {/* Recent activities */}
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
                                Kada napraviš plan ili sačuvaš račun, pojaviće
                                se ovde.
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
            </ScrollView>
            {calendarVisible && (
                <PeriodPicker
                    visible
                    period={period}
                    selectedDate={selectedDate}
                    onSelect={setSelectedDate}
                    onClose={() => setCalendarVisible(false)}
                />
            )}
        </SafeAreaView>
    );
}
