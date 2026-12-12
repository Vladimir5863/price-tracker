import { getSuggestions, type Suggestion } from "@/database/suggestions";
import { formatPrice } from "@/utils/format";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";

type Props = {
    value: string;
    onSelect: (suggestion: Suggestion) => void;
};

const normalize = (text: string) => text.trim().toLocaleLowerCase("sr");

export function NameSuggestions({ value, onSelect }: Props) {
    const db = useSQLiteContext();
    const [all, setAll] = useState<Suggestion[]>([]);

    useEffect(() => {
        getSuggestions(db)
            .then((rows) => {
                // za svaki naziv ostaje prvi red (najnovija cena ako postoji)
                const unique = new Map<string, Suggestion>();
                for (const row of rows) {
                    const key = normalize(row.name);
                    if (!unique.has(key)) unique.set(key, row);
                }
                setAll([...unique.values()]);
            })
            .catch((error) => console.error("Greška pri predlozima:", error));
    }, [db]);

    const search = normalize(value);
    if (search.length < 2) return null;

    const matches = all
        .filter((item) => {
            const name = normalize(item.name);
            return name.includes(search) && name !== search;
        })
        .slice(0, 4);

    return (
        <View className="mt-2 gap-1">
            {matches.map((item) => (
                <Pressable
                    key={item.name}
                    onPress={() => onSelect(item)}
                    className="rounded-xl bg-violet-50 px-4 py-3 dark:bg-violet-950"
                >
                    <Text className="font-semibold text-gray-900 dark:text-white">
                        {item.name}
                    </Text>
                    <Text className="text-xs text-gray-500 dark:text-gray-400">
                        {item.unit_price === null
                            ? `${item.unit} · iz plana`
                            : `${formatPrice(item.unit_price)} RSD / ${item.unit} · ${item.store_name}`}
                    </Text>
                </Pressable>
            ))}
        </View>
    );
}
