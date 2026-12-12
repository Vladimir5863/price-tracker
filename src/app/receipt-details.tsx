import { formatDate, formatPrice } from "@/utils/format";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Modal,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { SafeAreaView } from "react-native-safe-area-context";

import { PlanItemPicker } from "@/components/plan-item-picker";
import {
    addReceiptItem,
    deleteReceiptItem,
    getReceiptById,
    getReceiptItems,
    linkReceiptToPlan,
    updateReceiptItem,
    type Receipt,
    type ReceiptItem,
} from "@/database/receipts";
import { useAppTheme } from "@/theme/theme-provider";

type ItemForm = {
    name: string;
    quantity: string;
    unit: string;
    unit_price: string;
};

const emptyForm: ItemForm = {
    name: "",
    quantity: "",
    unit: "",
    unit_price: "",
};

export default function ReceiptDetailsScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const db = useSQLiteContext();
    const { isDark } = useAppTheme();

    const [receipt, setReceipt] = useState<Receipt | null>(null);
    const [items, setItems] = useState<ReceiptItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingItem, setEditingItem] = useState<ReceiptItem | null>(null);
    const [form, setForm] = useState<ItemForm>(emptyForm);
    const [planId, setPlanId] = useState<number | null>(null);

    const receiptId = Number(id);

    const loadDetails = useCallback(async () => {
        try {
            if (!Number.isInteger(receiptId) || receiptId <= 0) {
                throw new Error("Neispravan ID računa.");
            }

            const result = await getReceiptById(db, receiptId);

            if (!result) {
                setReceipt(null);
                setItems([]);
                return;
            }

            const receiptItems = await getReceiptItems(db, receiptId);

            setReceipt(result);
            setItems(receiptItems);
        } catch (error) {
            console.error("Greška pri učitavanju računa:", error);
            Alert.alert("Greška", "Detalji računa nisu mogli da se učitaju.");
        } finally {
            setLoading(false);
        }
    }, [db, receiptId]);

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

    const openEditModal = (item: ReceiptItem) => {
        setEditingItem(item);
        setForm({
            name: item.name,
            quantity: String(item.quantity),
            unit: item.unit,
            unit_price: String(item.unit_price),
        });
        setModalVisible(true);
    };

    const saveItem = async () => {
        const quantity = Number(form.quantity.replace(",", "."));
        const unitPrice = Number(form.unit_price.replace(",", "."));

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

        if (!Number.isFinite(unitPrice) || unitPrice < 0) {
            Alert.alert("Neispravna cena", "Unesi ispravnu cenu po jedinici.");
            return;
        }

        try {
            setSaving(true);

            const data = {
                name: form.name.trim(),
                quantity,
                unit: form.unit.trim(),
                unit_price: unitPrice,
            };

            if (editingItem) {
                await updateReceiptItem(db, editingItem.id, data);
            } else {
                await addReceiptItem(db, receiptId, data);
                const usedPlanId = receipt?.shopping_plan_id ?? planId;
                if (usedPlanId !== null) {
                    await linkReceiptToPlan(db, receiptId, usedPlanId);
                }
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

    const confirmDelete = (item: ReceiptItem) => {
        Alert.alert(
            "Obriši proizvod?",
            `Da li želiš da obrišeš „${item.name}“ sa računa?`,
            [
                { text: "Otkaži", style: "cancel" },
                {
                    text: "Obriši",
                    style: "destructive",
                    onPress: async () => {
                        try {
                            await deleteReceiptItem(db, item.id);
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

    if (!receipt) {
        return (
            <SafeAreaView className="flex-1 items-center justify-center bg-[#F8F7FC] px-6 dark:bg-gray-950">
                <Text className="text-lg font-bold text-gray-900 dark:text-white">
                    Račun nije pronađen
                </Text>
                <Text className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
                    Ovaj račun je možda obrisan.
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
                        Račun
                    </Text>

                    <Text className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                        {receipt.store_name}
                    </Text>

                    <Text className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                        Datum: {formatDate(receipt.receipt_date)}
                    </Text>

                    {receipt.note ? (
                        <Text className="mt-3 text-sm leading-5 text-gray-600 dark:text-gray-300">
                            {receipt.note}
                        </Text>
                    ) : null}

                    <View className="mt-5 rounded-xl bg-violet-50 p-4 dark:bg-violet-950">
                        <Text className="text-xs font-medium text-violet-700 dark:text-violet-300">
                            Ukupan iznos
                        </Text>
                        <Text className="mt-1 text-2xl font-bold text-violet-900 dark:text-violet-100">
                            {formatPrice(receipt.total)} RSD
                        </Text>
                    </View>

                    <View className="mt-3 flex-row justify-between">
                        <Text className="text-sm text-gray-500 dark:text-gray-400">
                            Broj stavki
                        </Text>
                        <Text className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                            {items.length}
                        </Text>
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
                        <Text className="text-3xl">🧾</Text>
                        <Text className="mt-3 font-bold text-gray-900 dark:text-white">
                            Nema proizvoda
                        </Text>
                        <Text className="mt-1 text-center text-sm text-gray-500 dark:text-gray-400">
                            Dodaj prvi proizvod na ovaj račun.
                        </Text>
                    </View>
                ) : (
                    <View className="rounded-2xl border border-gray-100 bg-white px-4 dark:border-gray-800 dark:bg-gray-900">
                        {items.map((item, index) => (
                            <Pressable
                                key={item.id}
                                onPress={() => openEditModal(item)}
                                className={`py-4 ${
                                    index !== items.length - 1
                                        ? "border-b border-gray-100 dark:border-gray-800"
                                        : ""
                                }`}
                            >
                                <View className="flex-row items-start justify-between">
                                    <View className="flex-1 pr-3">
                                        <Text className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                                            {item.name}
                                        </Text>
                                        <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                            {item.quantity} {item.unit} ×{" "}
                                            {formatPrice(item.unit_price)} RSD
                                        </Text>
                                    </View>

                                    <View className="items-end">
                                        <Text className="text-sm font-bold text-gray-900 dark:text-gray-100">
                                            {formatPrice(
                                                item.quantity * item.unit_price,
                                            )}{" "}
                                            RSD
                                        </Text>
                                        <Text className="mt-1 text-xs font-semibold text-violet-600 dark:text-violet-400">
                                            Izmeni
                                        </Text>
                                    </View>
                                </View>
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
                <View className="flex-1 bg-black/40 pt-12">
                    <View className="flex-1 rounded-t-3xl bg-[#F8F7FC] px-5 pt-5 dark:bg-gray-900">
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

                        <KeyboardAwareScrollView
                            style={{ flex: 1 }}
                            contentContainerStyle={{ paddingBottom: 32 }}
                            bottomOffset={30}
                            keyboardShouldPersistTaps="handled"
                            showsVerticalScrollIndicator={false}
                        >
                            {!editingItem && (
                                <View className="mb-4">
                                    <PlanItemPicker
                                        planId={
                                            receipt.shopping_plan_id ?? planId
                                        }
                                        lockedPlanId={receipt.shopping_plan_id}
                                        usedNames={items.map(
                                            (item) => item.name,
                                        )}
                                        onSelectPlan={setPlanId}
                                        onAdd={(planItem) =>
                                            setForm({
                                                name: planItem.name,
                                                quantity: String(
                                                    planItem.quantity,
                                                ),
                                                unit: planItem.unit,
                                                unit_price: "",
                                            })
                                        }
                                    />
                                </View>
                            )}
                            <Text className="mb-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
                                Naziv proizvoda
                            </Text>
                            <TextInput
                                value={form.name}
                                onChangeText={(name) =>
                                    setForm((current) => ({ ...current, name }))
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
                                    setForm((current) => ({ ...current, unit }))
                                }
                                placeholder="kom, kg, l..."
                                placeholderTextColor="#9CA3AF"
                                className="mb-4 rounded-xl border border-gray-200 bg-white px-4 py-3 text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                            />

                            <Text className="mb-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
                                Cena po jedinici (RSD)
                            </Text>
                            <TextInput
                                value={form.unit_price}
                                onChangeText={(unit_price) =>
                                    setForm((current) => ({
                                        ...current,
                                        unit_price,
                                    }))
                                }
                                keyboardType="decimal-pad"
                                placeholder="0.00"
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
                        </KeyboardAwareScrollView>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}
