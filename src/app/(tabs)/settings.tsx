import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import { useFocusEffect } from "expo-router";
import * as Sharing from "expo-sharing";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useMemo, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { getPlans, type ShoppingPlan } from "@/database/plans";
import { getReceipts, type Receipt } from "@/database/receipts";
import {
    exportAllData,
    exportPlan,
    exportReceipt,
    importAllData,
    importPlan,
    importReceipt,
    parseTransferFile,
    type TransferExport,
} from "@/database/transfer";
import { useAppTheme, type ThemeMode } from "@/theme/theme-provider";

type PlanFilter = "all" | "active" | "inactive";
type ReceiptFilter = "all" | "unpaid" | "paid";

function FilterChip({
    label,
    selected,
    onPress,
}: {
    label: string;
    selected: boolean;
    onPress: () => void;
}) {
    return (
        <Pressable
            onPress={onPress}
            className={`min-h-11 flex-1 items-center justify-center rounded-xl border px-2 py-3 ${
                selected
                    ? "border-violet-300 bg-violet-50 dark:border-violet-500 dark:bg-violet-950"
                    : "border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800"
            }`}
        >
            <Text
                className={`text-xs font-bold ${
                    selected
                        ? "text-violet-700 dark:text-violet-300"
                        : "text-gray-500 dark:text-gray-400"
                }`}
            >
                {label}
            </Text>
        </Pressable>
    );
}

export default function SettingsScreen() {
    const db = useSQLiteContext();
    const { theme, setTheme } = useAppTheme();

    const [plans, setPlans] = useState<ShoppingPlan[]>([]);
    const [receipts, setReceipts] = useState<Receipt[]>([]);
    const [loading, setLoading] = useState(false);

    const [planSearch, setPlanSearch] = useState("");
    const [planFilter, setPlanFilter] = useState<PlanFilter>("all");

    const [receiptSearch, setReceiptSearch] = useState("");
    const [receiptFilter, setReceiptFilter] = useState<ReceiptFilter>("all");

    const themeOptions: {
        value: ThemeMode;
        label: string;
        description: string;
        icon: keyof typeof Ionicons.glyphMap;
    }[] = [
        {
            value: "light",
            label: "Svetla",
            description: "Uvek koristi svetlu temu.",
            icon: "sunny-outline",
        },
        {
            value: "dark",
            label: "Tamna",
            description: "Uvek koristi tamnu temu.",
            icon: "moon-outline",
        },
        {
            value: "system",
            label: "Automatski",
            description: "Prati podešavanje telefona.",
            icon: "phone-portrait-outline",
        },
    ];

    const loadData = useCallback(async () => {
        try {
            const [plansData, receiptsData] = await Promise.all([
                getPlans(db, null),
                getReceipts(db, null),
            ]);

            setPlans(plansData);
            setReceipts(receiptsData);
        } catch {
            Alert.alert("Greška", "Nije moguće učitati podatke iz baze.");
        }
    }, [db]);

    useFocusEffect(
        useCallback(() => {
            void loadData();
        }, [loadData]),
    );

    const filteredPlans = useMemo(() => {
        const search = planSearch.trim().toLocaleLowerCase("sr");

        return plans.filter((plan) => {
            const matchesSearch = plan.name
                .toLocaleLowerCase("sr")
                .includes(search);

            const matchesStatus =
                planFilter === "all" ||
                (planFilter === "active" && Boolean(plan.is_active)) ||
                (planFilter === "inactive" && !Boolean(plan.is_active));

            return matchesSearch && matchesStatus;
        });
    }, [plans, planSearch, planFilter]);

    const filteredReceipts = useMemo(() => {
        const search = receiptSearch.trim().toLocaleLowerCase("sr");

        return receipts.filter((receipt) => {
            const matchesSearch = receipt.store_name
                .toLocaleLowerCase("sr")
                .includes(search);

            const matchesStatus =
                receiptFilter === "all" ||
                (receiptFilter === "paid" && Boolean(receipt.is_paid)) ||
                (receiptFilter === "unpaid" && !Boolean(receipt.is_paid));

            return matchesSearch && matchesStatus;
        });
    }, [receipts, receiptSearch, receiptFilter]);

    // Priprema datoteke i otvaranje sistemskog menija za čuvanje i deljenje.
    const shareFile = async (data: TransferExport, fileName: string) => {
        const directory = FileSystem.cacheDirectory;

        if (!directory) {
            throw new Error("Direktorijum za čuvanje datoteka nije dostupan.");
        }

        const fileUri = `${directory}${fileName}`;

        await FileSystem.writeAsStringAsync(
            fileUri,
            JSON.stringify(data, null, 2),
        );

        const available = await Sharing.isAvailableAsync();

        if (!available) {
            throw new Error("Deljenje datoteka nije dostupno na ovom uređaju.");
        }

        await Sharing.shareAsync(fileUri, {
            mimeType: "application/json",
            dialogTitle: "Export podataka",
            UTI: "public.json",
        });
    };

    const handleExportAll = async () => {
        try {
            setLoading(true);

            const data = await exportAllData(db);
            const date = new Date().toISOString().slice(0, 10);

            await shareFile(data, `price-tracker-${date}.json`);
        } catch (error) {
            Alert.alert(
                "Greška pri exportu",
                error instanceof Error
                    ? error.message
                    : "Nije moguće exportovati podatke.",
            );
        } finally {
            setLoading(false);
        }
    };

    const handleExportPlan = async (plan: ShoppingPlan) => {
        try {
            setLoading(true);

            const data = await exportPlan(db, plan.id);

            await shareFile(data, `plan-${plan.id}.json`);
        } catch (error) {
            Alert.alert(
                "Greška pri exportu",
                error instanceof Error
                    ? error.message
                    : "Nije moguće exportovati plan.",
            );
        } finally {
            setLoading(false);
        }
    };

    const handleExportReceipt = async (receipt: Receipt) => {
        try {
            setLoading(true);

            const data = await exportReceipt(db, receipt.id);

            await shareFile(data, `racun-${receipt.id}.json`);
        } catch (error) {
            Alert.alert(
                "Greška pri exportu",
                error instanceof Error
                    ? error.message
                    : "Nije moguće exportovati račun.",
            );
        } finally {
            setLoading(false);
        }
    };

    // Uvoz uvek dodaje podatke. Postojeći podaci se ne brišu.
    const performImport = async (content: string) => {
        try {
            setLoading(true);

            const file = parseTransferFile(content);

            if (file.type === "all") {
                const result = await importAllData(db, file);

                Alert.alert(
                    "Import uspešan",
                    `Uspešno su dodati podaci:

Planova: ${result.plans}
Stavki planova: ${result.planItems}
Računa: ${result.receipts}
Stavki računa: ${result.receiptItems}`,
                );
            } else if (file.type === "plan") {
                await importPlan(db, file);

                Alert.alert(
                    "Import uspešan",
                    "Plan i njegove stavke su uspešno dodati.",
                );
            } else {
                await importReceipt(db, file);

                Alert.alert(
                    "Import uspešan",
                    "Račun i njegove stavke su uspešno dodati.",
                );
            }

            await loadData();
        } catch (error) {
            Alert.alert(
                "Greška pri importu",
                error instanceof Error
                    ? error.message
                    : "Nije moguće importovati podatke.",
            );
        } finally {
            setLoading(false);
        }
    };

    const handleImport = async () => {
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: ["application/json", "text/json"],
                copyToCacheDirectory: true,
                multiple: false,
            });

            if (result.canceled || !result.assets.length) {
                return;
            }

            const content = await FileSystem.readAsStringAsync(
                result.assets[0].uri,
            );

            await performImport(content);
        } catch (error) {
            Alert.alert(
                "Greška",
                error instanceof Error
                    ? error.message
                    : "Nije moguće pročitati izabranu datoteku.",
            );
        }
    };

    const SectionTitle = ({
        title,
        subtitle,
    }: {
        title: string;
        subtitle?: string;
    }) => (
        <View className="mb-3">
            <Text className="text-lg font-bold text-[#241B35] dark:text-gray-100">
                {title}
            </Text>

            {subtitle ? (
                <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    {subtitle}
                </Text>
            ) : null}
        </View>
    );

    const SearchInput = ({
        value,
        onChangeText,
        placeholder,
    }: {
        value: string;
        onChangeText: (value: string) => void;
        placeholder: string;
    }) => (
        <View className="mb-3 flex-row items-center rounded-xl border border-gray-200 bg-white px-3 dark:border-gray-700 dark:bg-gray-800">
            <Ionicons name="search-outline" size={19} color="#9CA3AF" />

            <TextInput
                value={value}
                onChangeText={onChangeText}
                placeholder={placeholder}
                placeholderTextColor="#9CA3AF"
                className="min-h-12 flex-1 px-3 text-sm text-gray-900 dark:text-gray-100"
                autoCapitalize="none"
                returnKeyType="search"
            />

            {value.length > 0 && (
                <Pressable onPress={() => onChangeText("")} hitSlop={10}>
                    <Ionicons name="close-circle" size={19} color="#9CA3AF" />
                </Pressable>
            )}
        </View>
    );

    const ExportRow = ({
        title,
        subtitle,
        onPress,
    }: {
        title: string;
        subtitle: string;
        onPress: () => void;
    }) => (
        <Pressable
            onPress={onPress}
            disabled={loading}
            className="mb-2 flex-row items-center justify-between rounded-2xl border border-gray-100 bg-white p-4 dark:border-gray-700 dark:bg-gray-800"
        >
            <View className="mr-3 flex-1">
                <Text className="font-semibold text-[#241B35] dark:text-gray-100">
                    {title}
                </Text>

                <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {subtitle}
                </Text>
            </View>

            <View className="h-10 w-10 items-center justify-center rounded-full bg-violet-100 dark:bg-violet-950">
                <Ionicons name="share-outline" size={21} color="#A78BFA" />
            </View>
        </Pressable>
    );

    return (
        <SafeAreaView
            className="flex-1 bg-[#F8F7FC] dark:bg-[#171321]"
            edges={["top"]}
        >
            <ScrollView
                className="flex-1"
                contentContainerStyle={{
                    paddingHorizontal: 20,
                    paddingTop: 20,
                    paddingBottom: 120,
                }}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >
                <Text className="text-2xl font-bold text-[#241B35] dark:text-gray-100">
                    Podešavanja
                </Text>

                <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    Upravljaj izgledom i podacima svoje aplikacije.
                </Text>

                {/* Tema aplikacije */}
                <View className="mt-7">
                    <SectionTitle
                        title="Izgled aplikacije"
                        subtitle="Izaberi temu koja ti najviše odgovara."
                    />

                    <View className="gap-2">
                        {themeOptions.map((option) => {
                            const selected = theme === option.value;

                            return (
                                <Pressable
                                    key={option.value}
                                    onPress={() => void setTheme(option.value)}
                                    className={`flex-row items-center rounded-2xl border p-4 ${
                                        selected
                                            ? "border-violet-300 bg-violet-50 dark:border-violet-500 dark:bg-violet-950"
                                            : "border-gray-100 bg-white dark:border-gray-700 dark:bg-gray-800"
                                    }`}
                                >
                                    <View
                                        className={`mr-3 h-11 w-11 items-center justify-center rounded-xl ${
                                            selected
                                                ? "bg-violet-200 dark:bg-violet-900"
                                                : "bg-gray-100 dark:bg-gray-700"
                                        }`}
                                    >
                                        <Ionicons
                                            name={option.icon}
                                            size={22}
                                            color={
                                                selected ? "#8B5CF6" : "#9CA3AF"
                                            }
                                        />
                                    </View>

                                    <View className="flex-1">
                                        <Text
                                            className={`font-bold ${
                                                selected
                                                    ? "text-violet-800 dark:text-violet-200"
                                                    : "text-[#241B35] dark:text-gray-100"
                                            }`}
                                        >
                                            {option.label}
                                        </Text>

                                        <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                            {option.description}
                                        </Text>
                                    </View>

                                    <Ionicons
                                        name={
                                            selected
                                                ? "radio-button-on"
                                                : "radio-button-off"
                                        }
                                        size={22}
                                        color={selected ? "#8B5CF6" : "#9CA3AF"}
                                    />
                                </Pressable>
                            );
                        })}
                    </View>
                </View>

                {/* Import / Export */}
                <View className="mt-8">
                    <SectionTitle
                        title="Export i import podataka"
                        subtitle="Sačuvaj podatke ili ih prenesi na drugi uređaj."
                    />

                    <View className="mb-3 rounded-2xl bg-violet-50 p-4 dark:bg-violet-950">
                        <View className="flex-row items-center">
                            <Ionicons
                                name="cloud-download-outline"
                                size={25}
                                color="#8B5CF6"
                            />

                            <Text className="ml-3 flex-1 font-semibold text-[#4C1D95] dark:text-violet-200">
                                Upravljanje podacima
                            </Text>
                        </View>

                        <Text className="mt-2 text-sm leading-5 text-violet-900 dark:text-violet-200">
                            Možeš sačuvati sve podatke ili pojedinačan plan
                            odnosno račun. Pri importu se novi podaci dodaju
                            postojećim, bez brisanja prethodnih podataka.
                        </Text>
                    </View>

                    <Pressable
                        onPress={handleExportAll}
                        disabled={loading}
                        className="mb-3 flex-row items-center justify-center rounded-2xl bg-violet-700 p-4"
                    >
                        <Ionicons
                            name="share-outline"
                            size={21}
                            color="white"
                        />

                        <Text className="ml-2 font-bold text-white">
                            Export podataka
                        </Text>
                    </Pressable>

                    <Pressable
                        onPress={handleImport}
                        disabled={loading}
                        className="mb-5 flex-row items-center justify-center rounded-2xl border border-violet-200 bg-white p-4 dark:border-violet-800 dark:bg-gray-800"
                    >
                        <Ionicons
                            name="cloud-upload-outline"
                            size={21}
                            color="#A78BFA"
                        />

                        <Text className="ml-2 font-bold text-violet-700 dark:text-violet-300">
                            Import podataka
                        </Text>
                    </Pressable>
                </View>

                {/* Export planova */}
                <View className="mb-6">
                    <SectionTitle
                        title="Export planova"
                        subtitle="Pretraži i filtriraj planove koje želiš da sačuvaš ili podeliš."
                    />

                    <View className="mb-3 rounded-2xl border border-gray-100 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-800">
                        <SearchInput
                            value={planSearch}
                            onChangeText={setPlanSearch}
                            placeholder="Pretraži planove..."
                        />

                        <View className="flex-row gap-2">
                            <FilterChip
                                label="Svi"
                                selected={planFilter === "all"}
                                onPress={() => setPlanFilter("all")}
                            />

                            <FilterChip
                                label="Aktivni"
                                selected={planFilter === "active"}
                                onPress={() => setPlanFilter("active")}
                            />

                            <FilterChip
                                label="Neaktivni"
                                selected={planFilter === "inactive"}
                                onPress={() => setPlanFilter("inactive")}
                            />
                        </View>

                        <Text className="mt-3 text-xs text-gray-500 dark:text-gray-400">
                            Prikazano: {filteredPlans.length} od {plans.length}{" "}
                            planova
                        </Text>
                    </View>

                    {filteredPlans.length === 0 ? (
                        <View className="rounded-2xl bg-white p-4 dark:bg-gray-800">
                            <Text className="text-sm text-gray-500 dark:text-gray-400">
                                {plans.length === 0
                                    ? "Nema sačuvanih planova."
                                    : "Nema planova koji odgovaraju izabranim filterima."}
                            </Text>
                        </View>
                    ) : (
                        filteredPlans.map((plan) => (
                            <ExportRow
                                key={plan.id}
                                title={plan.name}
                                subtitle={`${plan.plan_date} · ${plan.item_count} stavki · ${plan.is_active ? "Aktivan" : "Neaktivan"}`}
                                onPress={() => handleExportPlan(plan)}
                            />
                        ))
                    )}
                </View>

                {/* Export računa */}
                <View className="mb-6">
                    <SectionTitle
                        title="Export računa"
                        subtitle="Pretraži i filtriraj račune koje želiš da sačuvaš ili podeliš."
                    />

                    <View className="mb-3 rounded-2xl border border-gray-100 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-800">
                        <SearchInput
                            value={receiptSearch}
                            onChangeText={setReceiptSearch}
                            placeholder="Pretraži prodavnice..."
                        />

                        <View className="flex-row gap-2">
                            <FilterChip
                                label="Svi"
                                selected={receiptFilter === "all"}
                                onPress={() => setReceiptFilter("all")}
                            />

                            <FilterChip
                                label="Neplaćeni"
                                selected={receiptFilter === "unpaid"}
                                onPress={() => setReceiptFilter("unpaid")}
                            />

                            <FilterChip
                                label="Plaćeni"
                                selected={receiptFilter === "paid"}
                                onPress={() => setReceiptFilter("paid")}
                            />
                        </View>

                        <Text className="mt-3 text-xs text-gray-500 dark:text-gray-400">
                            Prikazano: {filteredReceipts.length} od{" "}
                            {receipts.length} računa
                        </Text>
                    </View>

                    {filteredReceipts.length === 0 ? (
                        <View className="rounded-2xl bg-white p-4 dark:bg-gray-800">
                            <Text className="text-sm text-gray-500 dark:text-gray-400">
                                {receipts.length === 0
                                    ? "Nema sačuvanih računa."
                                    : "Nema računa koji odgovaraju izabranim filterima."}
                            </Text>
                        </View>
                    ) : (
                        filteredReceipts.map((receipt) => (
                            <ExportRow
                                key={receipt.id}
                                title={receipt.store_name}
                                subtitle={`${receipt.receipt_date} · ${receipt.total.toFixed(2)} RSD · ${receipt.is_paid ? "Plaćen" : "Neplaćen"}`}
                                onPress={() => handleExportReceipt(receipt)}
                            />
                        ))
                    )}
                </View>
            </ScrollView>

            {loading && (
                <View className="absolute inset-0 items-center justify-center bg-black/20">
                    <View className="rounded-2xl bg-white p-6 dark:bg-gray-800">
                        <ActivityIndicator size="large" color="#8B5CF6" />

                        <Text className="mt-3 font-medium text-[#241B35] dark:text-gray-100">
                            Obrada podataka...
                        </Text>
                    </View>
                </View>
            )}
        </SafeAreaView>
    );
}
