import type { SQLiteDatabase } from "expo-sqlite";

const KEY = "monthly_budget";

export async function getBudget(db: SQLiteDatabase) {
    const row = await db.getFirstAsync<{ setting_value: string }>(
        "SELECT setting_value FROM app_settings WHERE setting_key = ?;",
        [KEY],
    );
    return Number(row?.setting_value ?? 0);
}

// 0 znači da budžet nije postavljen
export async function saveBudget(db: SQLiteDatabase, value: number) {
    await db.runAsync(
        `INSERT INTO app_settings (setting_key, setting_value)
         VALUES (?, ?)
         ON CONFLICT(setting_key)
         DO UPDATE SET setting_value = excluded.setting_value;`,
        [KEY, String(value)],
    );
}
