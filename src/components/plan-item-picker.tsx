import { getOpenPlanIds, getRemainingPlanItems } from "@/database/plan-items";
import {
    getPlans,
    type ShoppingPlan,
    type ShoppingPlanItem,
} from "@/database/plans";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";

type Props = {
    planId: number | null;
    usedNames: string[];
    lockedPlanId?: number | null;
    onSelectPlan: (planId: number | null) => void;
    onAdd: (item: ShoppingPlanItem) => void;
};

const normalize = (text: string) => text.trim().toLocaleLowerCase("sr");

export function PlanItemPicker({
    planId,
    usedNames,
    lockedPlanId = null,
    onSelectPlan,
    onAdd,
}: Props) {
    const db = useSQLiteContext();
    const [plans, setPlans] = useState<ShoppingPlan[]>([]);
    const [items, setItems] = useState<ShoppingPlanItem[]>([]);

    useEffect(() => {
        Promise.all([getPlans(db, null), getOpenPlanIds(db)])
            .then(([all, open]) => {
                const openIds = new Set(open.map((row) => row.id));
                setPlans(
                    all.filter((plan) =>
                        lockedPlanId === null
                            ? plan.is_active && openIds.has(plan.id)
                            : plan.id === lockedPlanId,
                    ),
                );
            })
            .catch(console.error);
    }, [db, lockedPlanId]);

    useEffect(() => {
        setItems([]);
        if (planId === null) return;
        getRemainingPlanItems(db, planId).then(setItems).catch(console.error);
    }, [db, planId]);

    if (plans.length === 0) return null;

    const used = new Set(usedNames.map(normalize));
    const remaining = items.filter((item) => !used.has(normalize(item.name)));

    return (
        <View className="my-6 rounded-3xl border border-violet-100 bg-violet-50 p-4 dark:border-violet-900 dark:bg-[#211A35]">
            <Text className="text-base font-bold text-gray-900 dark:text-white">
                Dodaj iz plana
            </Text>
            <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Izaberi plan, pa dodirni proizvod.
            </Text>

            <View className="mt-4 flex-row flex-wrap gap-2">
                {plans.map((plan) => {
                    const selected = plan.id === planId;
                    return (
                        <Pressable
                            key={plan.id}
                            onPress={() =>
                                onSelectPlan(selected ? null : plan.id)
                            }
                            className={`rounded-full px-4 py-2 ${
                                selected
                                    ? "bg-violet-600"
                                    : "bg-white dark:bg-[#302747]"
                            }`}
                        >
                            <Text
                                className={`text-sm font-semibold ${
                                    selected
                                        ? "text-white"
                                        : "text-violet-700 dark:text-violet-200"
                                }`}
                            >
                                {plan.name}
                            </Text>
                        </Pressable>
                    );
                })}
            </View>

            {planId !== null && (
                <View className="mt-4 gap-3 border-t border-violet-200 pt-4 dark:border-violet-900">
                    {remaining.map((item) => (
                        <Pressable
                            key={item.id}
                            onPress={() => onAdd(item)}
                            className="flex-row items-center rounded-2xl bg-white px-4 py-3 dark:bg-[#1C1A24]"
                        >
                            <View className="flex-1 pr-3">
                                <Text className="font-semibold text-gray-900 dark:text-white">
                                    {item.name}
                                </Text>
                                <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                    {item.quantity} {item.unit}
                                </Text>
                            </View>

                            <View className="h-8 w-8 items-center justify-center rounded-full bg-violet-600">
                                <Text className="text-lg font-bold text-white">
                                    +
                                </Text>
                            </View>
                        </Pressable>
                    ))}

                    {remaining.length === 0 && (
                        <Text className="text-center text-sm text-gray-500 dark:text-gray-400">
                            Svi proizvodi iz plana su dodati.
                        </Text>
                    )}
                </View>
            )}
        </View>
    );
}
