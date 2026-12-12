import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type Period = "month" | "year";

type SpendingRecord = {
    receipt_date: string;
    total: number;
};

type Activity = {
    id: number;
    title: string;
    subtitle: string;
    date: string;
    type: "plan" | "receipt";
    status: number;
};

type HomeStatistics = {
    plans: number;
    receipts: number;
};

function parseReceiptDate(value: string): Date | null {
    if (!value) return null;

    // YYYY-MM-DD
    const isoMatch = value.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);

    if (isoMatch) {
        return new Date(
            Number(isoMatch[1]),
            Number(isoMatch[2]) - 1,
            Number(isoMatch[3]),
        );
    }

    // DD.MM.YYYY ili DD/MM/YYYY
    const localMatch = value.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})$/);

    if (localMatch) {
        return new Date(
            Number(localMatch[3]),
            Number(localMatch[2]) - 1,
            Number(localMatch[1]),
        );
    }

    return null;
}

function formatDate(value: string) {
    const date = parseReceiptDate(value);

    if (!date) return value;

    return date.toLocaleDateString("sr-RS", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
}

function formatPrice(value: number) {
    return value.toLocaleString("sr-RS", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

const MONTHS = [
    "Januar",
    "Februar",
    "Mart",
    "April",
    "Maj",
    "Jun",
    "Jul",
    "Avgust",
    "Septembar",
    "Oktobar",
    "Novembar",
    "Decembar",
];

const SHORT_MONTHS = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "Maj",
    "Jun",
    "Jul",
    "Avg",
    "Sep",
    "Okt",
    "Nov",
    "Dec",
];

export default function HomeScreen() {
    const router = useRouter();
    const db = useSQLiteContext();

    const [period, setPeriod] = useState<Period>("month");
    const [selectedDate, setSelectedDate] = useState(() => new Date());

    const [calendarVisible, setCalendarVisible] = useState(false);
    const [calendarDate, setCalendarDate] = useState(() => {
        const today = new Date();
        return new Date(today.getFullYear(), today.getMonth(), 1);
    });

    const [spendingRecords, setSpendingRecords] = useState<SpendingRecord[]>(
        [],
    );

    const [activities, setActivities] = useState<Activity[]>([]);

    const [statistics, setStatistics] = useState<HomeStatistics>({
        plans: 0,
        receipts: 0,
    });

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

    const openCalendar = () => {
        setCalendarDate(
            new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1),
        );

        setCalendarVisible(true);
    };

    const changeCalendarPeriod = (direction: -1 | 1) => {
        setCalendarDate((current) => {
            const yearChange = period === "month" ? 1 : 12;

            const next = new Date(
                current.getFullYear() + direction * yearChange,
                current.getMonth(),
                1,
            );

            if (next.getFullYear() > now.getFullYear()) {
                return current;
            }

            return next;
        });
    };

    const selectCalendarMonth = (month: number) => {
        const year = calendarDate.getFullYear();

        setSelectedDate(new Date(year, month, 1));
        setCalendarVisible(false);
    };

    const selectCalendarYear = (year: number) => {
        setSelectedDate(new Date(year, 0, 1));
        setCalendarVisible(false);
    };

    const calendarYears = useMemo(
        () =>
            Array.from(
                { length: 12 },
                (_, index) => calendarDate.getFullYear() - 5 + index,
            ),
        [calendarDate],
    );

    const isCalendarFuturePeriod =
        period === "month"
            ? calendarDate.getFullYear() >= now.getFullYear()
            : calendarYears[11] >= now.getFullYear();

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
            ? selectedDate.toLocaleDateString("sr-RS", {
                  month: "long",
                  year: "numeric",
              })
            : selectedDate.getFullYear().toString();

    useFocusEffect(
        useCallback(() => {
            let active = true;

            async function loadDashboard() {
                try {
                    const [records, planCount, receiptCount, latestActivities] =
                        await Promise.all([
                            db.getAllAsync<SpendingRecord>(
                                `
                            SELECT
                                r.receipt_date,
                                COALESCE(
                                    SUM(ri.quantity * ri.unit_price),
                                    0
                                ) AS total
                            FROM receipts r
                            LEFT JOIN receipt_items ri
                                ON ri.receipt_id = r.id
                            WHERE r.is_paid = 1
                            GROUP BY r.id, r.receipt_date;
                            `,
                            ),

                            db.getFirstAsync<{ count: number }>(
                                `
                            SELECT COUNT(*) AS count
                            FROM shopping_plans;
                            `,
                            ),

                            db.getFirstAsync<{ count: number }>(
                                `
                            SELECT COUNT(*) AS count
                            FROM receipts;
                            `,
                            ),

                            db.getAllAsync<Activity>(
                                `
                            SELECT *
                            FROM (
                                SELECT
                                    id,
                                    name AS title,
                                    'Plan kupovine' AS subtitle,
                                    plan_date AS date,
                                    'plan' AS type,
                                    is_active AS status,
                                    created_at AS sort_date
                                FROM shopping_plans

                                UNION ALL

                                SELECT
                                    id,
                                    store_name AS title,
                                    'Račun' AS subtitle,
                                    receipt_date AS date,
                                    'receipt' AS type,
                                    is_paid AS status,
                                    created_at AS sort_date
                                FROM receipts
                            )
                            ORDER BY sort_date DESC, id DESC
                            LIMIT 5;
                            `,
                            ),
                        ]);

                    if (!active) return;

                    setSpendingRecords(records);
                    setActivities(latestActivities);

                    setStatistics({
                        plans: planCount?.count ?? 0,
                        receipts: receiptCount?.count ?? 0,
                    });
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

            {/* Custom month/year calendar */}
            <Modal
                visible={calendarVisible}
                transparent
                animationType="fade"
                statusBarTranslucent
                onRequestClose={() => setCalendarVisible(false)}
            >
                <View className="flex-1 justify-center bg-black/50 px-5">
                    <Pressable
                        onPress={() => setCalendarVisible(false)}
                        className="absolute inset-0"
                    />

                    <View className="overflow-hidden rounded-3xl bg-white p-5 dark:bg-[#1C1A24]">
                        {/* Calendar header */}
                        <View className="mb-5 flex-row items-center justify-between">
                            <View>
                                <Text className="text-xs font-semibold uppercase tracking-widest text-violet-500 dark:text-violet-400">
                                    Izbor perioda
                                </Text>

                                <Text className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
                                    {period === "month"
                                        ? "Izaberi mesec"
                                        : "Izaberi godinu"}
                                </Text>
                            </View>

                            <Pressable
                                onPress={() => setCalendarVisible(false)}
                                className="h-10 w-10 items-center justify-center rounded-full bg-gray-100 dark:bg-[#302B3B]"
                            >
                                <Ionicons
                                    name="close"
                                    size={21}
                                    color="#9CA3AF"
                                />
                            </Pressable>
                        </View>

                        {/* Calendar navigation */}
                        <View className="mb-5 flex-row items-center justify-between rounded-2xl bg-violet-50 px-3 py-3 dark:bg-[#302747]">
                            <Pressable
                                onPress={() => changeCalendarPeriod(-1)}
                                className="h-10 w-10 items-center justify-center rounded-xl bg-white dark:bg-[#49405D]"
                            >
                                <Ionicons
                                    name="chevron-back"
                                    size={20}
                                    color="#A78BFA"
                                />
                            </Pressable>

                            <View className="items-center">
                                <Text className="text-lg font-bold text-violet-900 dark:text-violet-200">
                                    {period === "month"
                                        ? calendarDate.getFullYear()
                                        : `${calendarYears[0]} – ${calendarYears[11]}`}
                                </Text>

                                <Text className="mt-0.5 text-xs text-violet-600 dark:text-violet-300">
                                    {period === "month"
                                        ? "Izbor meseca"
                                        : "Izbor godine"}
                                </Text>
                            </View>

                            <Pressable
                                onPress={() => changeCalendarPeriod(1)}
                                disabled={isCalendarFuturePeriod}
                                className="h-10 w-10 items-center justify-center rounded-xl bg-white disabled:opacity-30 dark:bg-[#49405D]"
                            >
                                <Ionicons
                                    name="chevron-forward"
                                    size={20}
                                    color="#A78BFA"
                                />
                            </Pressable>
                        </View>

                        {period === "month" ? (
                            /* Month selection */
                            <View className="flex-row flex-wrap">
                                {MONTHS.map((month, index) => {
                                    const isSelected =
                                        selectedDate.getFullYear() ===
                                            calendarDate.getFullYear() &&
                                        selectedDate.getMonth() === index;

                                    const isCurrentMonth =
                                        now.getFullYear() ===
                                            calendarDate.getFullYear() &&
                                        now.getMonth() === index;

                                    const isFuture =
                                        calendarDate.getFullYear() >
                                            now.getFullYear() ||
                                        (calendarDate.getFullYear() ===
                                            now.getFullYear() &&
                                            index > now.getMonth());

                                    return (
                                        <View
                                            key={month}
                                            className="w-1/3 p-1.5"
                                        >
                                            <Pressable
                                                onPress={() =>
                                                    selectCalendarMonth(index)
                                                }
                                                disabled={isFuture}
                                                className={`items-center justify-center rounded-2xl py-4 ${
                                                    isSelected
                                                        ? "bg-violet-600"
                                                        : isCurrentMonth
                                                          ? "border-2 border-violet-400 bg-violet-50 dark:bg-violet-950"
                                                          : "bg-gray-50 dark:bg-[#302B3B]"
                                                }`}
                                            >
                                                <Text
                                                    className={`text-sm font-bold ${
                                                        isSelected
                                                            ? "text-white"
                                                            : isFuture
                                                              ? "text-gray-300 dark:text-gray-600"
                                                              : "text-gray-700 dark:text-gray-200"
                                                    }`}
                                                >
                                                    {SHORT_MONTHS[index]}
                                                </Text>
                                            </Pressable>
                                        </View>
                                    );
                                })}
                            </View>
                        ) : (
                            /* Year selection */
                            <View className="flex-row flex-wrap">
                                {calendarYears.map((year) => {
                                    const isSelected =
                                        selectedDate.getFullYear() === year;

                                    const isCurrentYear =
                                        now.getFullYear() === year;

                                    const isFuture = year > now.getFullYear();

                                    return (
                                        <View
                                            key={year}
                                            className="w-1/3 p-1.5"
                                        >
                                            <Pressable
                                                onPress={() =>
                                                    selectCalendarYear(year)
                                                }
                                                disabled={isFuture}
                                                className={`items-center justify-center rounded-2xl py-5 ${
                                                    isSelected
                                                        ? "bg-violet-600"
                                                        : isCurrentYear
                                                          ? "border-2 border-violet-400 bg-violet-50 dark:bg-violet-950"
                                                          : "bg-gray-50 dark:bg-[#302B3B]"
                                                }`}
                                            >
                                                <Text
                                                    className={`text-base font-bold ${
                                                        isSelected
                                                            ? "text-white"
                                                            : isFuture
                                                              ? "text-gray-300 dark:text-gray-600"
                                                              : "text-gray-700 dark:text-gray-200"
                                                    }`}
                                                >
                                                    {year}
                                                </Text>
                                            </Pressable>
                                        </View>
                                    );
                                })}
                            </View>
                        )}

                        {/* Today shortcut */}
                        <Pressable
                            onPress={() => {
                                const today = new Date();

                                setSelectedDate(today);
                                setCalendarDate(
                                    new Date(
                                        today.getFullYear(),
                                        today.getMonth(),
                                        1,
                                    ),
                                );
                                setCalendarVisible(false);
                            }}
                            className="mt-5 flex-row items-center justify-center rounded-xl bg-violet-50 py-3 dark:bg-violet-950"
                        >
                            <Ionicons
                                name="today-outline"
                                size={18}
                                color="#A78BFA"
                            />

                            <Text className="ml-2 text-sm font-bold text-violet-700 dark:text-violet-200">
                                Vrati na tekući{" "}
                                {period === "month" ? "mesec" : "godinu"}
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}
