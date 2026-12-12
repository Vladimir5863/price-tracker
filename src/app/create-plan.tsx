import AppAlert, { type AlertState } from "@/components/app-alert";
import { NameSuggestions } from "@/components/name-suggestions";
import { createPlan, type NewShoppingPlanItem } from "@/database/plans";
import { useAppTheme } from "@/theme/theme-provider";
import { parseNumber, toDatabaseDate, toDisplayDate } from "@/utils/format";
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker, {
    type DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useState } from "react";
import { Platform, Pressable, Text, TextInput, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { SafeAreaView } from "react-native-safe-area-context";

type PlanItemForm = {
    id: string;
    name: string;
    quantity: string;
    unit: string;
};

const createEmptyItem = (): PlanItemForm => ({
    id: Math.random().toString(36).slice(2),
    name: "",
    quantity: "",
    unit: "",
});

export default function CreatePlanScreen() {
    const router = useRouter();
    const db = useSQLiteContext();
    const { isDark } = useAppTheme();

    const [name, setName] = useState("");
    const [date, setDate] = useState(new Date());
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [items, setItems] = useState<PlanItemForm[]>([createEmptyItem()]);
    const [saving, setSaving] = useState(false);
    const [alert, setAlert] = useState<AlertState | null>(null);

    const inputClass =
        "mt-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-base text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100";

    const updateItem = (
        id: string,
        field: keyof Omit<PlanItemForm, "id">,
        value: string,
    ) => {
        setItems((current) =>
            current.map((item) =>
                item.id === id ? { ...item, [field]: value } : item,
            ),
        );
    };

    const removeItem = (id: string) => {
        setItems((current) => current.filter((item) => item.id !== id));
    };

    const handleDateChange = (
        event: DateTimePickerEvent,
        selectedDate?: Date,
    ) => {
        setShowDatePicker(Platform.OS === "ios");

        if (event.type === "set" && selectedDate) {
            setDate(selectedDate);
        }
    };

    const handleAlertConfirm = () => {
        const callback = alert?.onConfirm;
        setAlert(null);
        if (callback) callback();
    };

    const savePlan = async () => {
        if (!name.trim()) {
            setAlert({
                title: "Nedostaje naziv plana",
                message: "Unesi naziv plana kupovine.",
                variant: "warning",
            });
            return;
        }

        if (items.length === 0) {
            setAlert({
                title: "Plan nema proizvode",
                message: "Dodaj bar jedan proizvod u plan.",
                variant: "warning",
            });
            return;
        }

        const preparedItems: NewShoppingPlanItem[] = [];

        for (let index = 0; index < items.length; index++) {
            const item = items[index];
            const quantity = parseNumber(item.quantity);

            if (
                !item.name.trim() ||
                !Number.isFinite(quantity) ||
                quantity <= 0 ||
                !item.unit.trim()
            ) {
                setAlert({
                    title: `Proveri stavku ${index + 1}`,
                    message:
                        "Unesi naziv proizvoda, količinu veću od nule i jedinicu mere.",
                    variant: "warning",
                });
                return;
            }

            preparedItems.push({
                name: item.name.trim(),
                quantity,
                unit: item.unit.trim(),
            });
        }

        try {
            setSaving(true);

            await createPlan(db, name, toDatabaseDate(date), preparedItems);

            setAlert({
                title: "Plan je sačuvan!",
                message: `Plan „${name.trim()}“ uspešno je kreiran.`,
                variant: "success",
                onConfirm: () => router.back(),
            });
        } catch (error) {
            console.error("Greška pri čuvanju plana:", error);
            setAlert({
                title: "Čuvanje nije uspelo",
                message: "Plan nije mogao da se sačuva. Pokušaj ponovo.",
                variant: "error",
            });
        } finally {
            setSaving(false);
        }
    };

    return (
        <SafeAreaView
            className="flex-1 bg-[#F8F7FC] dark:bg-gray-950"
            edges={["bottom"]}
        >
            <KeyboardAwareScrollView
                bottomOffset={30}
                style={{ flex: 1 }}
                contentContainerStyle={{
                    paddingHorizontal: 20,
                    paddingTop: 20,
                    paddingBottom: 40,
                }}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >
                <View className="mb-6">
                    <Text className="text-2xl font-bold text-gray-900 dark:text-white">
                        Novi plan
                    </Text>
                    <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        Unesi naziv, datum i proizvode koje planiraš da kupiš.
                    </Text>
                </View>

                <View className="mb-5 rounded-2xl border border-gray-100 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                    <Text className="text-base font-bold text-gray-900 dark:text-white">
                        Osnovni podaci
                    </Text>

                    <Text className="mt-4 text-sm font-semibold text-gray-700 dark:text-gray-300">
                        Naziv plana
                    </Text>
                    <TextInput
                        value={name}
                        onChangeText={setName}
                        placeholder="Npr. Nedeljna kupovina"
                        placeholderTextColor={isDark ? "#9CA3AF" : "#9CA3AF"}
                        className={inputClass}
                    />

                    <Text className="mt-4 text-sm font-semibold text-gray-700 dark:text-gray-300">
                        Datum
                    </Text>

                    <Pressable
                        onPress={() => setShowDatePicker(true)}
                        className="mt-2 min-h-12 flex-row items-center justify-between rounded-xl border border-gray-200 bg-white px-4 py-3 dark:border-gray-700 dark:bg-gray-800"
                    >
                        <Text className="text-base text-gray-900 dark:text-gray-100">
                            {toDisplayDate(date)}
                        </Text>
                        <Ionicons
                            name="calendar-outline"
                            size={21}
                            color="#8B5CF6"
                        />
                    </Pressable>

                    {showDatePicker && (
                        <View className="mt-2 overflow-hidden rounded-xl bg-gray-50 dark:bg-gray-800">
                            <DateTimePicker
                                value={date}
                                mode="date"
                                display={
                                    Platform.OS === "ios"
                                        ? "spinner"
                                        : "default"
                                }
                                themeVariant={isDark ? "dark" : "light"}
                                onChange={handleDateChange}
                            />
                            {Platform.OS === "ios" && (
                                <Pressable
                                    onPress={() => setShowDatePicker(false)}
                                    className="items-center border-t border-gray-200 py-3 dark:border-gray-700"
                                >
                                    <Text className="font-semibold text-violet-700 dark:text-violet-400">
                                        Potvrdi datum
                                    </Text>
                                </Pressable>
                            )}
                        </View>
                    )}
                </View>

                <View className="mb-4">
                    <View className="mb-3 flex-row items-center justify-between">
                        <View>
                            <Text className="text-base font-bold text-gray-900 dark:text-white">
                                Proizvodi
                            </Text>
                            <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                Dodaj proizvode, količine i jedinice mere.
                            </Text>
                        </View>

                        <View className="rounded-full bg-violet-100 px-3 py-1 dark:bg-violet-950">
                            <Text className="text-xs font-bold text-violet-700 dark:text-violet-300">
                                {items.length} stavki
                            </Text>
                        </View>
                    </View>

                    {items.map((item, index) => (
                        <View
                            key={item.id}
                            className="mb-3 rounded-2xl border border-gray-100 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
                        >
                            <View className="mb-3 flex-row items-center justify-between">
                                <Text className="text-sm font-bold text-gray-800 dark:text-gray-200">
                                    Stavka {index + 1}
                                </Text>

                                {items.length > 1 && (
                                    <Pressable
                                        onPress={() => removeItem(item.id)}
                                        hitSlop={8}
                                    >
                                        <Text className="text-sm font-semibold text-red-500">
                                            Ukloni
                                        </Text>
                                    </Pressable>
                                )}
                            </View>

                            <Text className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                                Naziv proizvoda
                            </Text>
                            <TextInput
                                value={item.name}
                                onChangeText={(value) =>
                                    updateItem(item.id, "name", value)
                                }
                                placeholder="Npr. Mleko"
                                placeholderTextColor="#9CA3AF"
                                className={inputClass}
                            />
                            <NameSuggestions
                                value={item.name}
                                onSelect={(suggestion) => {
                                    updateItem(
                                        item.id,
                                        "name",
                                        suggestion.name,
                                    );
                                    updateItem(
                                        item.id,
                                        "unit",
                                        suggestion.unit,
                                    );
                                }}
                            />

                            <View className="mt-4 flex-row gap-3">
                                <View className="flex-1">
                                    <Text className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                                        Količina
                                    </Text>
                                    <TextInput
                                        value={item.quantity}
                                        onChangeText={(value) =>
                                            updateItem(
                                                item.id,
                                                "quantity",
                                                value,
                                            )
                                        }
                                        keyboardType="decimal-pad"
                                        placeholder="1"
                                        placeholderTextColor="#9CA3AF"
                                        className={inputClass}
                                    />
                                </View>

                                <View className="flex-1">
                                    <Text className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                                        Jedinica mere
                                    </Text>
                                    <TextInput
                                        value={item.unit}
                                        onChangeText={(value) =>
                                            updateItem(item.id, "unit", value)
                                        }
                                        placeholder="Npr. kg"
                                        placeholderTextColor="#9CA3AF"
                                        className={inputClass}
                                    />
                                </View>
                            </View>
                        </View>
                    ))}

                    <Pressable
                        onPress={() =>
                            setItems((current) => [
                                ...current,
                                createEmptyItem(),
                            ])
                        }
                        className="flex-row items-center justify-center rounded-xl border border-dashed border-violet-300 bg-violet-50 py-4 dark:border-violet-800 dark:bg-violet-950/40"
                    >
                        <Text className="text-sm font-bold text-violet-700 dark:text-violet-300">
                            + Dodaj stavku
                        </Text>
                    </Pressable>
                </View>

                <Pressable
                    onPress={savePlan}
                    disabled={saving}
                    className={`items-center rounded-xl py-4 ${
                        saving ? "bg-violet-400" : "bg-violet-600"
                    }`}
                >
                    <Text className="text-base font-bold text-white">
                        {saving ? "Čuvanje..." : "Sačuvaj plan"}
                    </Text>
                </Pressable>
            </KeyboardAwareScrollView>

            <AppAlert
                visible={!!alert}
                title={alert?.title ?? ""}
                message={alert?.message ?? ""}
                variant={alert?.variant}
                onPrimary={handleAlertConfirm}
                onClose={handleAlertConfirm}
            />
        </SafeAreaView>
    );
}
