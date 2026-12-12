import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
    addPlanItem,
    deletePlanItem,
    getPlanById,
    updatePlanItem,
    type ShoppingPlanItem,
} from "@/database/plans";
import { useAppTheme } from "@/theme/theme-provider";

type PlanDetails = {
    id: number;
    name: string;
    plan_date: string;
};

type ItemForm = {
    name: string;
    quantity: string;
    unit: string;
};

const emptyForm: ItemForm = {
    name: "",
    quantity: "1",
    unit: "kom",
};

export default function PlanDetailsScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const db = useSQLiteContext();
    const { isDark } = useAppTheme();

    const [plan, setPlan] = useState<PlanDetails | null>(null);
    const [items, setItems] = useState<ShoppingPlanItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingItem, setEditingItem] = useState<ShoppingPlanItem | null>(
        null,
    );
    const [form, setForm] = useState<ItemForm>(emptyForm);

    const planId = Number(id);

    const loadDetails = useCallback(async () => {
        try {
            if (!Number.isInteger(planId) || planId <= 0) {
                throw new Error("Neispravan ID plana.");
            }

            const result = await db.getFirstAsync<PlanDetails>(
                `SELECT id, name, plan_date
                 FROM shopping_plans
                 WHERE id = ?;`,
                [planId],
            );

            if (!result) {
                setPlan(null);
                setItems([]);
                return;
            }

            const planItems = await getPlanById(db, planId);
            setPlan(result);
            setItems(planItems);
        } catch (error) {
            console.error("Greška pri učitavanju plana:", error);
            Alert.alert("Greška", "Detalji plana nisu mogli da se učitaju.");
        } finally {
            setLoading(false);
        }
    }, [db, planId]);

    useFocusEffect(
        useCallback(() => {
            setLoading(true);
            void loadDetails();
        }, [loadDetails]),
    );

    const openAddModal = () => {
        setEditingItem(null);
        setForm(emptyForm);
        setModalVisible(true);
    };

    const openEditModal = (item: ShoppingPlanItem) => {
        setEditingItem(item);
        setForm({
            name: item.name,
            quantity: String(item.quantity),
            unit: item.unit,
        });
        setModalVisible(true);
    };

    const saveItem = async () => {
        const quantity = Number(form.quantity.replace(",", "."));

        if (!form.name.trim()) {
            Alert.alert("Nedostaje naziv", "Unesi naziv proizvoda.");
            return;
        }

        if (!Number.isFinite(quantity) || quantity <= 0) {
            Alert.alert("Neispravna količina", "Unesi količinu veću od nule.");
            return;
        }

        if (!form.unit.trim()) {
            Alert.alert("Nedostaje jedinica", "Unesi jedinicu mere.");
            return;
        }

        try {
            setSaving(true);

            const data = {
                name: form.name.trim(),
                quantity,
                unit: form.unit.trim(),
            };

            if (editingItem) {
                await updatePlanItem(db, editingItem.id, data);
            } else {
                await addPlanItem(db, planId, data);
            }

            setModalVisible(false);
            setEditingItem(null);
            setForm(emptyForm);
            await loadDetails();
        } catch (error) {
            console.error("Greška pri čuvanju proizvoda:", error);
            Alert.alert("Greška", "Proizvod nije mogao da se sačuva.");
        } finally {
            setSaving(false);
        }
    };

    const confirmDelete = (item: ShoppingPlanItem) => {
        Alert.alert(
            "Obriši proizvod?",
            `Da li želiš da obrišeš „${item.name}“ iz plana?`,
            [
                { text: "Otkaži", style: "cancel" },
                {
                    text: "Obriši",
                    style: "destructive",
                    onPress: async () => {
                        try {
                            await deletePlanItem(db, item.id);
                            await loadDetails();
                        } catch (error) {
                            console.error(
                                "Greška pri brisanju proizvoda:",
                                error,
                            );
                            Alert.alert(
                                "Greška",
                                "Proizvod nije mogao da se obriše.",
                            );
                        }
                    },
                },
            ],
        );
    };

    if (loading) {
        return (
            <SafeAreaView className="flex-1 items-center justify-center bg-[#F8F7FC] dark:bg-gray-950">
                <ActivityIndicator size="large" color="#8B5CF6" />
            </SafeAreaView>
        );
    }

    if (!plan) {
        return (
            <SafeAreaView className="flex-1 items-center justify-center bg-[#F8F7FC] px-6 dark:bg-gray-950">
                <Text className="text-lg font-bold text-gray-900 dark:text-white">
                    Plan nije pronađen
                </Text>
                <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
                    Ovaj plan je možda obrisan.
                </Text>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView
            className="flex-1 bg-[#F8F7FC] dark:bg-gray-950"
            edges={["bottom"]}
        >
            <ScrollView
                className="flex-1"
                contentContainerClassName="px-5 pb-28 pt-5"
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >
                <View className="mb-5 rounded-2xl border border-gray-100 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
                    <Text className="text-xs font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                        Plan kupovine
                    </Text>
                    <Text className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                        {plan.name}
                    </Text>
                    <Text className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                        Datum plana: {plan.plan_date}
                    </Text>

                    <View className="mt-5 flex-row gap-3">
                        <View className="flex-1 rounded-xl bg-violet-50 p-3 dark:bg-violet-950">
                            <Text className="text-xl font-bold text-violet-700 dark:text-violet-300">
                                {items.length}
                            </Text>
                            <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                {items.length === 1 ? "Proizvod" : "Proizvoda"}
                            </Text>
                        </View>
                        <View className="flex-1 justify-center rounded-xl bg-gray-50 p-3 dark:bg-gray-800">
                            <Text className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                                {items.reduce(
                                    (sum, item) => sum + item.quantity,
                                    0,
                                )}{" "}
                                ukupno
                            </Text>
                            <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                Jedinica količine
                            </Text>
                        </View>
                    </View>
                </View>

                <View className="mb-3 flex-row items-center justify-between">
                    <View>
                        <Text className="text-base font-bold text-gray-900 dark:text-white">
                            Proizvodi
                        </Text>
                        <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                            Dodirni proizvod za izmenu.
                        </Text>
                    </View>

                    <Pressable
                        onPress={openAddModal}
                        className="rounded-xl bg-violet-600 px-4 py-3"
                    >
                        <Text className="text-sm font-bold text-white">
                            + Dodaj
                        </Text>
                    </Pressable>
                </View>

                {items.length === 0 ? (
                    <View className="items-center rounded-2xl border border-gray-100 bg-white p-7 dark:border-gray-800 dark:bg-gray-900">
                        <Text className="text-3xl">🛒</Text>
                        <Text className="mt-3 font-bold text-gray-900 dark:text-white">
                            Nema proizvoda
                        </Text>
                        <Text className="mt-1 text-center text-sm text-gray-500 dark:text-gray-400">
                            Dodaj prvi proizvod u ovaj plan.
                        </Text>
                    </View>
                ) : (
                    <View className="rounded-2xl border border-gray-100 bg-white px-4 dark:border-gray-800 dark:bg-gray-900">
                        {items.map((item, index) => (
                            <Pressable
                                key={item.id}
                                onPress={() => openEditModal(item)}
                                className={`flex-row items-center py-4 ${
                                    index !== items.length - 1
                                        ? "border-b border-gray-100 dark:border-gray-800"
                                        : ""
                                }`}
                            >
                                <View className="mr-3 h-10 w-10 items-center justify-center rounded-xl bg-violet-50 dark:bg-violet-950">
                                    <Text className="text-lg">🛍️</Text>
                                </View>
                                <View className="flex-1">
                                    <Text className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                                        {item.name}
                                    </Text>
                                    <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                        {item.quantity} {item.unit}
                                    </Text>
                                </View>
                                <Text className="text-sm font-semibold text-violet-600 dark:text-violet-400">
                                    Izmeni
                                </Text>
                            </Pressable>
                        ))}
                    </View>
                )}
            </ScrollView>

            <Modal
                visible={modalVisible}
                transparent
                animationType="slide"
                onRequestClose={() => setModalVisible(false)}
                statusBarTranslucent
            >
                <KeyboardAvoidingView
                    className="flex-1 justify-end bg-black/40"
                    behavior="padding"
                    keyboardVerticalOffset={Platform.OS === "ios" ? 10 : 0}
                >
                    <View className="max-h-[85%] rounded-t-3xl bg-[#F8F7FC] px-5 pb-8 pt-5 dark:bg-gray-900">
                        <View className="mb-5 flex-row items-center justify-between">
                            <Text className="text-xl font-bold text-gray-900 dark:text-white">
                                {editingItem
                                    ? "Izmeni proizvod"
                                    : "Novi proizvod"}
                            </Text>
                            <Pressable
                                onPress={() => setModalVisible(false)}
                                className="rounded-full bg-gray-200 px-3 py-2 dark:bg-gray-700"
                            >
                                <Text className="font-semibold text-gray-600 dark:text-gray-200">
                                    ✕
                                </Text>
                            </Pressable>
                        </View>

                        <ScrollView
                            keyboardShouldPersistTaps="handled"
                            showsVerticalScrollIndicator={false}
                        >
                            <Text className="mb-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
                                Naziv proizvoda
                            </Text>
                            <TextInput
                                value={form.name}
                                onChangeText={(name) =>
                                    setForm((current) => ({
                                        ...current,
                                        name,
                                    }))
                                }
                                placeholder="Npr. Mleko"
                                placeholderTextColor="#9CA3AF"
                                className="mb-4 rounded-xl border border-gray-200 bg-white px-4 py-3 text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                            />

                            <Text className="mb-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
                                Količina
                            </Text>
                            <TextInput
                                value={form.quantity}
                                onChangeText={(quantity) =>
                                    setForm((current) => ({
                                        ...current,
                                        quantity,
                                    }))
                                }
                                keyboardType="decimal-pad"
                                placeholder="1"
                                placeholderTextColor="#9CA3AF"
                                className="mb-4 rounded-xl border border-gray-200 bg-white px-4 py-3 text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                            />

                            <Text className="mb-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
                                Jedinica mere
                            </Text>
                            <TextInput
                                value={form.unit}
                                onChangeText={(unit) =>
                                    setForm((current) => ({
                                        ...current,
                                        unit,
                                    }))
                                }
                                placeholder="kom, kg, l..."
                                placeholderTextColor="#9CA3AF"
                                className="mb-5 rounded-xl border border-gray-200 bg-white px-4 py-3 text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                            />

                            <Pressable
                                onPress={() => void saveItem()}
                                disabled={saving}
                                className="items-center rounded-xl bg-violet-600 py-4"
                            >
                                <Text className="font-bold text-white">
                                    {saving
                                        ? "Čuvanje..."
                                        : editingItem
                                          ? "Sačuvaj izmene"
                                          : "Dodaj proizvod"}
                                </Text>
                            </Pressable>

                            {editingItem && (
                                <Pressable
                                    onPress={() => {
                                        setModalVisible(false);
                                        confirmDelete(editingItem);
                                    }}
                                    className="mt-3 items-center rounded-xl bg-red-50 py-4 dark:bg-red-950/40"
                                >
                                    <Text className="font-semibold text-red-600 dark:text-red-400">
                                        Obriši proizvod
                                    </Text>
                                </Pressable>
                            )}
                        </ScrollView>
                    </View>
                </KeyboardAvoidingView>
            </Modal>
        </SafeAreaView>
    );
}
