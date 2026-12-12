import { MONTHS, SHORT_MONTHS } from "@/constants/months";
import { Ionicons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";

export type Period = "month" | "year";

type Props = {
    visible: boolean;
    period: Period;
    selectedDate: Date;
    onSelect: (date: Date) => void;
    onClose: () => void;
};

export function PeriodPicker({
    visible,
    period,
    selectedDate,
    onSelect,
    onClose,
}: Props) {
    const [calendarDate, setCalendarDate] = useState(
        () => new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1),
    );
    const now = new Date();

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

        onSelect(new Date(year, month, 1));
        onClose();
    };

    const selectCalendarYear = (year: number) => {
        onSelect(new Date(year, 0, 1));
        onClose();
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

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={() => onClose()}
        >
            <View className="flex-1 justify-center bg-black/50 px-5">
                <Pressable
                    onPress={() => onClose()}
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
                            onPress={() => onClose()}
                            className="h-10 w-10 items-center justify-center rounded-full bg-gray-100 dark:bg-[#302B3B]"
                        >
                            <Ionicons name="close" size={21} color="#9CA3AF" />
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
                                    <View key={month} className="w-1/3 p-1.5">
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
                                    <View key={year} className="w-1/3 p-1.5">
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
                            onSelect(new Date());
                            onClose();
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
    );
}
