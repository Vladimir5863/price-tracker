import { getBudget, saveBudget } from "@/database/budget";
import { formatPrice, parseNumber } from "@/utils/format";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import { Alert, Pressable, Text, TextInput, View } from "react-native";

export function BudgetCard({ spent }: { spent: number }) {
    const db = useSQLiteContext();
    const [budget, setBudget] = useState(0);
    const [editing, setEditing] = useState(false);
    const [input, setInput] = useState("");

    useEffect(() => {
        getBudget(db).then(setBudget).catch(console.error);
    }, [db]);

    const save = async () => {
        const value = input.trim() ? parseNumber(input.trim()) : 0;
        if (!Number.isFinite(value) || value < 0) {
            Alert.alert("Neispravan iznos", "Unesi broj, npr. 20000.");
            return;
        }
        try {
            await saveBudget(db, value);
            setBudget(value);
            setEditing(false);
        } catch (error) {
            console.error(error);
            Alert.alert("Greška", "Budžet nije sačuvan.");
        }
    };

    const over = budget > 0 && spent > budget;
    const percent = budget > 0 ? Math.min((spent / budget) * 100, 100) : 0;

    return (
        <View className="mb-7 rounded-3xl border border-violet-100 bg-white p-5 dark:border-[#302B3B] dark:bg-[#1C1A24]">
            <View className="flex-row items-center justify-between">
                <Text className="text-lg font-bold text-gray-900 dark:text-white">
                    Mesečni budžet
                </Text>
                <Pressable
                    hitSlop={10}
                    onPress={() => {
                        setInput(budget > 0 ? String(budget) : "");
                        setEditing(!editing);
                    }}
                >
                    <Text className="font-semibold text-violet-600 dark:text-violet-300">
                        {editing ? "Otkaži" : budget > 0 ? "Izmeni" : "Postavi"}
                    </Text>
                </Pressable>
            </View>

            {editing ? (
                <View className="mt-4 flex-row gap-3">
                    <TextInput
                        value={input}
                        onChangeText={setInput}
                        keyboardType="decimal-pad"
                        placeholder="Npr. 20000"
                        placeholderTextColor="#9CA3AF"
                        className="flex-1 rounded-xl border border-gray-200 px-4 py-3 text-gray-900 dark:border-gray-700 dark:text-white"
                    />
                    <Pressable
                        onPress={() => void save()}
                        className="justify-center rounded-xl bg-violet-600 px-5"
                    >
                        <Text className="font-bold text-white">Sačuvaj</Text>
                    </Pressable>
                </View>
            ) : budget > 0 ? (
                <>
                    <View className="mt-4 h-3 overflow-hidden rounded-full bg-gray-100 dark:bg-[#302B3B]">
                        <View
                            className={`h-3 rounded-full ${over ? "bg-red-500" : "bg-violet-600"}`}
                            style={{ width: `${percent}%` }}
                        />
                    </View>
                    <Text
                        className={`mt-3 text-sm ${over ? "text-red-500" : "text-gray-500 dark:text-gray-400"}`}
                    >
                        {over
                            ? `Prekoračeno za ${formatPrice(spent - budget)} RSD`
                            : `Ostalo ${formatPrice(budget - spent)} od ${formatPrice(budget)} RSD`}
                    </Text>
                </>
            ) : (
                <Text className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                    Budžet još nije postavljen.
                </Text>
            )}
        </View>
    );
}
