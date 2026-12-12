import type { SQLiteDatabase } from "expo-sqlite";

export type Suggestion = {
    name: string;
    unit: string;
    unit_price: number | null;
    store_name: string | null;
};

// prvo računi (imaju cenu), pa planovi
export function getSuggestions(db: SQLiteDatabase) {
    return db.getAllAsync<Suggestion>(`
        SELECT name, unit, unit_price, store_name
        FROM (
            SELECT ri.name, ri.unit, ri.unit_price, r.store_name,
                   0 AS source, r.receipt_date AS date, ri.id
            FROM receipt_items ri
            JOIN receipts r ON r.id = ri.receipt_id
            UNION ALL
            SELECT name, unit, NULL, NULL, 1, '', id
            FROM shopping_plan_items
        )
        ORDER BY source, date DESC, id DESC;
    `);
}
