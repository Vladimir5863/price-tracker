import { useFocusEffect, useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import AppAlert, { type AlertVariant } from "@/components/app-alert";
import {
    deleteReceipt,
    getReceipts,
    updateReceiptStatus,
    type Receipt,
} from "@/database/receipts";

type AlertState = {
    title: string;
    message: string;
    variant: AlertVariant;
    primaryText: string;
    secondaryText?: string;
    onConfirm?: () => void;
};

function formatPrice(value: number) {
    return value.toLocaleString("sr-RS", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

function FilterOption({
    label,
    checked,
    onPress,
}: {
    label: string;
    checked: boolean;
    onPress: () => void;
}) {
    return (
        <Pressable
            onPress={onPress}
            accessibilityRole="checkbox"
            accessibilityState={{ checked }}
            className={`min-h-[76px] flex-1 items-center justify-center rounded-2xl border px-2 py-3 ${
                checked
                    ? "border-violet-300 bg-violet-50 dark:border-violet-700 dark:bg-violet-950"
                    : "border-gray-200 bg-gray-50 dark:border-[#393442] dark:bg-[#25222D]"
            }`}
        >
            <View
                className={`mb-2 h-7 w-7 items-center justify-center rounded-full ${
                    checked ? "bg-violet-600" : "bg-gray-200 dark:bg-[#494352]"
                }`}
            >
                <Text className="text-sm font-bold text-white">
                    {checked ? "✓" : ""}
                </Text>
            </View>

            <Text
                className={`text-sm font-bold ${
                    checked
                        ? "text-violet-800 dark:text-violet-200"
                        : "text-gray-600 dark:text-gray-300"
                }`}
            >
                {label}
            </Text>
        </Pressable>
    );
}

export default function ReceiptsScreen() {
    const router = useRouter();
    const db = useSQLiteContext();

    const [receipts, setReceipts] = useState<Receipt[]>([]);
    const [loading, setLoading] = useState(true);
    const [showPaid, setShowPaid] = useState(false);
    const [showUnpaid, setShowUnpaid] = useState(true);
    const [alert, setAlert] = useState<AlertState | null>(null);

    const loadReceipts = useCallback(async () => {
        try {
            if (!showPaid && !showUnpaid) {
                setReceipts([]);
                return;
            }

            const status =
                showPaid && showUnpaid ? null : showPaid ? true : false;

            setReceipts(await getReceipts(db, status));
        } catch (error) {
            console.error("Greška pri učitavanju računa:", error);
            setAlert({
                title: "Greška pri učitavanju",
                message: "Računi trenutno nisu dostupni. Pokušaj ponovo.",
                variant: "error",
                primaryText: "U redu",
            });
        } finally {
            setLoading(false);
        }
    }, [db, showPaid, showUnpaid]);

    useFocusEffect(
        useCallback(() => {
            setLoading(true);
            void loadReceipts();
        }, [loadReceipts]),
    );

    const changeStatus = async (receipt: Receipt) => {
        try {
            await updateReceiptStatus(db, receipt.id, receipt.is_paid !== 1);
            await loadReceipts();
        } catch (error) {
            console.error("Greška pri promeni statusa računa:", error);
            setAlert({
                title: "Promena nije uspela",
                message: "Status računa nije mogao da se promeni.",
                variant: "error",
                primaryText: "U redu",
            });
        }
    };

    const confirmStatusChange = (receipt: Receipt) => {
        const markingPaid = receipt.is_paid !== 1;

        setAlert({
            title: markingPaid ? "Označi kao plaćen" : "Označi kao neplaćen",
            message: markingPaid
                ? `Račun iz prodavnice „${receipt.store_name}“ biće označen kao plaćen.`
                : `Račun iz prodavnice „${receipt.store_name}“ biće označen kao neplaćen.`,
            variant: "info",
            primaryText: markingPaid
                ? "Označi kao plaćen"
                : "Označi kao neplaćen",
            secondaryText: "Otkaži",
            onConfirm: () => changeStatus(receipt),
        });
    };

    const confirmDelete = (receipt: Receipt) => {
        setAlert({
            title: "Obriši račun?",
            message: `Račun iz prodavnice „${receipt.store_name}“ i sve njegove stavke biće trajno obrisani.`,
            variant: "warning",
            primaryText: "Obriši",
            secondaryText: "Otkaži",
            onConfirm: async () => {
                try {
                    await deleteReceipt(db, receipt.id);
                    await loadReceipts();
                } catch (error) {
                    console.error("Greška pri brisanju računa:", error);
                    setAlert({
                        title: "Brisanje nije uspelo",
                        message: "Račun nije mogao da se obriše.",
                        variant: "error",
                        primaryText: "U redu",
                    });
                }
            },
        });
    };

    const closeAlert = () => setAlert(null);

    const handleAlertConfirm = () => {
        const callback = alert?.onConfirm;
        setAlert(null);
        if (callback) void callback();
    };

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
                <View className="mb-7 flex-row items-center justify-between">
                    <View className="flex-1 pr-3">
                        <Text className="text-2xl font-bold text-gray-900 dark:text-white">
                            Računi
                        </Text>
                        <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                            Prati kupovine i proveravaj troškove.
                        </Text>
                    </View>

                    <Pressable
                        onPress={() => router.push("/create-receipt")}
                        className="rounded-xl bg-violet-600 px-4 py-3"
                    >
                        <Text className="text-sm font-bold text-white">
                            + Novi
                        </Text>
                    </Pressable>
                </View>

                <View className="mb-5 rounded-2xl border border-gray-100 bg-white p-4 dark:border-[#302B3B] dark:bg-[#1C1A24]">
                    <Text className="text-base font-bold text-gray-900 dark:text-white">
                        Prikaži račune
                    </Text>

                    <Text className="mb-4 mt-1 text-xs text-gray-500 dark:text-gray-400">
                        Izaberi status računa koje želiš da vidiš.
                    </Text>

                    <View className="flex-row gap-3">
                        <FilterOption
                            label="Neplaćeni"
                            checked={showUnpaid}
                            onPress={() => setShowUnpaid((value) => !value)}
                        />

                        <FilterOption
                            label="Plaćeni"
                            checked={showPaid}
                            onPress={() => setShowPaid((value) => !value)}
                        />
                    </View>
                </View>

                <View className="mb-4 flex-row items-center justify-between">
                    <Text className="text-base font-bold text-gray-900 dark:text-white">
                        Svi računi
                    </Text>

                    <Text className="text-sm text-gray-500 dark:text-gray-400">
                        {receipts.length}{" "}
                        {receipts.length === 1 ? "račun" : "računa"}
                    </Text>
                </View>

                {loading ? (
                    <View className="rounded-2xl bg-white p-8 dark:bg-[#1C1A24]">
                        <Text className="text-center text-sm text-gray-500 dark:text-gray-400">
                            Učitavanje računa...
                        </Text>
                    </View>
                ) : receipts.length === 0 ? (
                    <View className="items-center rounded-2xl border border-gray-100 bg-white px-6 py-10 dark:border-[#302B3B] dark:bg-[#1C1A24]">
                        <Text className="text-3xl">🧾</Text>

                        <Text className="mt-4 text-lg font-bold text-gray-900 dark:text-white">
                            {!showPaid && !showUnpaid
                                ? "Nijedan filter nije izabran"
                                : "Nema računa"}
                        </Text>

                        <Text className="mt-2 text-center text-sm leading-5 text-gray-500 dark:text-gray-400">
                            {!showPaid && !showUnpaid
                                ? "Uključi bar jedan filter da bi video račune."
                                : "Kada evidentiraš kupovinu, račun će se pojaviti ovde."}
                        </Text>

                        {showUnpaid && (
                            <Pressable
                                onPress={() => router.push("/create-receipt")}
                                className="mt-5 rounded-xl bg-violet-600 px-5 py-3"
                            >
                                <Text className="font-bold text-white">
                                    Evidentiraj račun
                                </Text>
                            </Pressable>
                        )}
                    </View>
                ) : (
                    receipts.map((receipt) => (
                        <View
                            key={receipt.id}
                            className="mb-3 rounded-2xl border border-gray-100 bg-white p-4 dark:border-[#302B3B] dark:bg-[#1C1A24]"
                        >
                            <Pressable
                                onPress={() =>
                                    router.push(
                                        `/receipt-details?id=${receipt.id}`,
                                    )
                                }
                            >
                                <View className="flex-row items-start justify-between">
                                    <View className="flex-1 pr-3">
                                        <Text className="text-base font-bold text-gray-900 dark:text-white">
                                            {receipt.store_name}
                                        </Text>

                                        <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                                            {receipt.receipt_date}
                                        </Text>
                                    </View>

                                    <Text className="text-base font-bold text-gray-900 dark:text-white">
                                        {formatPrice(receipt.total)} RSD
                                    </Text>
                                </View>

                                <View className="mt-3 flex-row items-center justify-between">
                                    <Text className="text-xs text-gray-500 dark:text-gray-400">
                                        {receipt.item_count}{" "}
                                        {receipt.item_count === 1
                                            ? "stavka"
                                            : "stavki"}
                                    </Text>

                                    <View
                                        className={`rounded-full px-3 py-1 ${
                                            receipt.is_paid
                                                ? "bg-emerald-50 dark:bg-emerald-950"
                                                : "bg-amber-50 dark:bg-amber-950"
                                        }`}
                                    >
                                        <Text
                                            className={`text-xs font-semibold ${
                                                receipt.is_paid
                                                    ? "text-emerald-700 dark:text-emerald-300"
                                                    : "text-amber-700 dark:text-amber-300"
                                            }`}
                                        >
                                            {receipt.is_paid
                                                ? "Plaćen"
                                                : "Neplaćen"}
                                        </Text>
                                    </View>
                                </View>

                                <Text className="mt-3 text-xs font-semibold text-violet-600 dark:text-violet-400">
                                    Otvori detalje →
                                </Text>
                            </Pressable>

                            <View className="mt-4 flex-row justify-end gap-2 border-t border-gray-100 pt-3 dark:border-[#302B3B]">
                                <Pressable
                                    onPress={() => confirmDelete(receipt)}
                                    className="rounded-lg bg-red-50 px-3 py-2 dark:bg-red-950"
                                >
                                    <Text className="text-xs font-semibold text-red-600 dark:text-red-300">
                                        Obriši
                                    </Text>
                                </Pressable>

                                <Pressable
                                    onPress={() => confirmStatusChange(receipt)}
                                    className="rounded-lg bg-violet-50 px-3 py-2 dark:bg-violet-950"
                                >
                                    <Text className="text-xs font-semibold text-violet-700 dark:text-violet-300">
                                        {receipt.is_paid
                                            ? "Označi neplaćen"
                                            : "Označi plaćen"}
                                    </Text>
                                </Pressable>
                            </View>
                        </View>
                    ))
                )}
            </ScrollView>

            <AppAlert
                visible={!!alert}
                title={alert?.title ?? ""}
                message={alert?.message ?? ""}
                variant={alert?.variant}
                primaryText={alert?.primaryText}
                secondaryText={alert?.secondaryText}
                onPrimary={handleAlertConfirm}
                onSecondary={closeAlert}
                onClose={closeAlert}
            />
        </SafeAreaView>
    );
}
