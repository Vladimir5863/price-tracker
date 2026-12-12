import { useFocusEffect, useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import AppAlert, { type AlertVariant } from "@/components/app-alert";
import {
    deletePlan,
    getPlans,
    updatePlanStatus,
    type ShoppingPlan,
} from "@/database/plans";

type AlertState = {
    title: string;
    message: string;
    variant: AlertVariant;
    primaryText: string;
    secondaryText?: string;
    onConfirm?: () => void;
};

function formatDate(value: string) {
    const [year, month, day] = value.split("-");
    if (!year || !month || !day) return value;
    return `${day}.${month}.${year}.`;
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

export default function PlansScreen() {
    const router = useRouter();
    const db = useSQLiteContext();

    const [plans, setPlans] = useState<ShoppingPlan[]>([]);
    const [loading, setLoading] = useState(true);
    const [showActive, setShowActive] = useState(true);
    const [showInactive, setShowInactive] = useState(false);
    const [alert, setAlert] = useState<AlertState | null>(null);

    const loadPlans = useCallback(async () => {
        try {
            if (!showActive && !showInactive) {
                setPlans([]);
                return;
            }

            const status =
                showActive && showInactive ? null : showActive ? true : false;

            setPlans(await getPlans(db, status));
        } catch (error) {
            console.error("Greška pri učitavanju planova:", error);
            setAlert({
                title: "Greška pri učitavanju",
                message: "Planovi trenutno nisu dostupni. Pokušaj ponovo.",
                variant: "error",
                primaryText: "U redu",
            });
        } finally {
            setLoading(false);
        }
    }, [db, showActive, showInactive]);

    useFocusEffect(
        useCallback(() => {
            setLoading(true);
            void loadPlans();
        }, [loadPlans]),
    );

    const changeStatus = async (plan: ShoppingPlan) => {
        try {
            await updatePlanStatus(db, plan.id, plan.is_active !== 1);
            await loadPlans();
        } catch (error) {
            console.error("Greška pri promeni statusa plana:", error);
            setAlert({
                title: "Promena nije uspela",
                message: "Status plana nije mogao da se promeni.",
                variant: "error",
                primaryText: "U redu",
            });
        }
    };

    const confirmStatusChange = (plan: ShoppingPlan) => {
        const activating = plan.is_active !== 1;

        setAlert({
            title: activating ? "Aktiviraj plan" : "Deaktiviraj plan",
            message: activating
                ? `Plan „${plan.name}“ ponovo će biti aktivan.`
                : `Plan „${plan.name}“ biće deaktiviran. Njegovi proizvodi ostaju sačuvani.`,
            variant: "info",
            primaryText: activating ? "Aktiviraj" : "Deaktiviraj",
            secondaryText: "Otkaži",
            onConfirm: () => changeStatus(plan),
        });
    };

    const confirmDelete = (plan: ShoppingPlan) => {
        setAlert({
            title: "Obriši plan?",
            message: `Plan „${plan.name}“ i svi proizvodi u njemu biće trajno obrisani.`,
            variant: "warning",
            primaryText: "Obriši",
            secondaryText: "Otkaži",
            onConfirm: async () => {
                try {
                    await deletePlan(db, plan.id);
                    await loadPlans();
                } catch (error) {
                    console.error("Greška pri brisanju plana:", error);
                    setAlert({
                        title: "Brisanje nije uspelo",
                        message: "Plan nije mogao da se obriše.",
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
                            Planovi
                        </Text>
                        <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                            Organizuj proizvode koje planiraš da kupiš.
                        </Text>
                    </View>

                    <Pressable
                        onPress={() => router.push("/create-plan")}
                        className="rounded-xl bg-violet-600 px-4 py-3"
                    >
                        <Text className="text-sm font-bold text-white">
                            + Novi
                        </Text>
                    </Pressable>
                </View>

                <View className="mb-5 rounded-2xl border border-gray-100 bg-white p-4 dark:border-[#302B3B] dark:bg-[#1C1A24]">
                    <Text className="text-base font-bold text-gray-900 dark:text-white">
                        Prikaži planove
                    </Text>

                    <Text className="mb-4 mt-1 text-xs text-gray-500 dark:text-gray-400">
                        Izaberi koje planove želiš da vidiš.
                    </Text>

                    <View className="flex-row gap-3">
                        <FilterOption
                            label="Aktivni"
                            checked={showActive}
                            onPress={() => setShowActive((value) => !value)}
                        />

                        <FilterOption
                            label="Neaktivni"
                            checked={showInactive}
                            onPress={() => setShowInactive((value) => !value)}
                        />
                    </View>
                </View>

                <View className="mb-4 flex-row items-center justify-between">
                    <Text className="text-base font-bold text-gray-900 dark:text-white">
                        Svi planovi
                    </Text>
                    <Text className="text-sm text-gray-500 dark:text-gray-400">
                        {plans.length} {plans.length === 1 ? "plan" : "planova"}
                    </Text>
                </View>

                {loading ? (
                    <View className="rounded-2xl bg-white p-8 dark:bg-[#1C1A24]">
                        <Text className="text-center text-sm text-gray-500 dark:text-gray-400">
                            Učitavanje planova...
                        </Text>
                    </View>
                ) : plans.length === 0 ? (
                    <View className="items-center rounded-2xl border border-gray-100 bg-white px-6 py-10 dark:border-[#302B3B] dark:bg-[#1C1A24]">
                        <Text className="text-3xl">🛒</Text>

                        <Text className="mt-4 text-lg font-bold text-gray-900 dark:text-white">
                            {!showActive && !showInactive
                                ? "Nijedan filter nije izabran"
                                : "Nema planova"}
                        </Text>

                        <Text className="mt-2 text-center text-sm leading-5 text-gray-500 dark:text-gray-400">
                            {!showActive && !showInactive
                                ? "Uključi bar jedan filter da bi video planove."
                                : "Napravi novi plan kupovine i dodaj proizvode koje želiš da kupiš."}
                        </Text>

                        {showActive && (
                            <Pressable
                                onPress={() => router.push("/create-plan")}
                                className="mt-5 rounded-xl bg-violet-600 px-5 py-3"
                            >
                                <Text className="font-bold text-white">
                                    Napravi prvi plan
                                </Text>
                            </Pressable>
                        )}
                    </View>
                ) : (
                    plans.map((plan) => (
                        <View
                            key={plan.id}
                            className="mb-3 rounded-2xl border border-gray-100 bg-white p-4 dark:border-[#302B3B] dark:bg-[#1C1A24]"
                        >
                            <Pressable
                                onPress={() =>
                                    router.push(`/plan-details?id=${plan.id}`)
                                }
                            >
                                <View className="flex-row items-center justify-between">
                                    <Text className="flex-1 pr-3 text-base font-bold text-gray-900 dark:text-white">
                                        {plan.name}
                                    </Text>

                                    <View
                                        className={`rounded-full px-3 py-1 ${
                                            plan.is_active
                                                ? "bg-emerald-50 dark:bg-emerald-950"
                                                : "bg-gray-100 dark:bg-[#302B3B]"
                                        }`}
                                    >
                                        <Text
                                            className={`text-xs font-semibold ${
                                                plan.is_active
                                                    ? "text-emerald-700 dark:text-emerald-300"
                                                    : "text-gray-500 dark:text-gray-400"
                                            }`}
                                        >
                                            {plan.is_active
                                                ? "Aktivan"
                                                : "Neaktivan"}
                                        </Text>
                                    </View>
                                </View>

                                <View className="mt-3 flex-row">
                                    <View className="flex-1">
                                        <Text className="text-xs text-gray-400 dark:text-gray-500">
                                            Datum
                                        </Text>
                                        <Text className="mt-1 text-sm font-medium text-gray-700 dark:text-gray-200">
                                            {formatDate(plan.plan_date)}
                                        </Text>
                                    </View>

                                    <View className="flex-1">
                                        <Text className="text-xs text-gray-400 dark:text-gray-500">
                                            Proizvodi
                                        </Text>
                                        <Text className="mt-1 text-sm font-medium text-gray-700 dark:text-gray-200">
                                            {plan.item_count}
                                        </Text>
                                    </View>
                                </View>

                                <Text className="mt-3 text-xs font-semibold text-violet-600 dark:text-violet-400">
                                    Otvori detalje →
                                </Text>
                            </Pressable>

                            <View className="mt-4 flex-row justify-end gap-2 border-t border-gray-100 pt-3 dark:border-[#302B3B]">
                                <Pressable
                                    onPress={() => confirmDelete(plan)}
                                    className="rounded-lg bg-red-50 px-3 py-2 dark:bg-red-950"
                                >
                                    <Text className="text-xs font-semibold text-red-600 dark:text-red-300">
                                        Obriši
                                    </Text>
                                </Pressable>

                                <Pressable
                                    onPress={() => confirmStatusChange(plan)}
                                    className="rounded-lg bg-violet-50 px-3 py-2 dark:bg-violet-950"
                                >
                                    <Text className="text-xs font-semibold text-violet-700 dark:text-violet-300">
                                        {plan.is_active
                                            ? "Deaktiviraj"
                                            : "Aktiviraj"}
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
