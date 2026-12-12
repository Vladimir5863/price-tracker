import { createPlan, type ShoppingPlanItem } from "@/database/plans";
import { formatDate, toDatabaseDate } from "@/utils/format";
import { useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useState } from "react";
import { Alert, Pressable, Share, Text, View } from "react-native";

type Props = {
    name: string;
    date: string;
    items: ShoppingPlanItem[];
};

export function PlanActions({ name, date, items }: Props) {
    const db = useSQLiteContext();
    const router = useRouter();
    const [copying, setCopying] = useState(false);

    const copy = async () => {
        try {
            setCopying(true);
            const id = await createPlan(
                db,
                `${name} (kopija)`,
                toDatabaseDate(new Date()),
                items,
            );
            router.replace(`/plan-details?id=${id}`);
            Alert.alert("Plan je kopiran", "Sada gledaš novu kopiju.");
        } catch (error) {
            console.error(error);
            Alert.alert("Greška", "Plan nije mogao da se kopira.");
        } finally {
            setCopying(false);
        }
    };

    const share = async () => {
        const list = items
            .map((item) => `• ${item.name} - ${item.quantity} ${item.unit}`)
            .join("\n");
        try {
            await Share.share({
                message: `${name} (${formatDate(date)})\n\n${list}`,
            });
        } catch (error) {
            console.error(error);
            Alert.alert("Greška", "Lista nije mogla da se podeli.");
        }
    };

    if (items.length === 0) return null;

    return (
        <View className="my-4 flex-row gap-3">
            <Pressable
                onPress={() => void copy()}
                disabled={copying}
                className="flex-1 items-center rounded-xl bg-violet-600 py-3"
            >
                <Text className="font-bold text-white">Kopiraj plan</Text>
            </Pressable>
            <Pressable
                onPress={() => void share()}
                className="flex-1 items-center rounded-xl border border-violet-400 py-3"
            >
                <Text className="font-bold text-violet-600 dark:text-violet-300">
                    Podeli listu
                </Text>
            </Pressable>
        </View>
    );
}
