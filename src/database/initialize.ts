import type { SQLiteDatabase } from "expo-sqlite";

export async function initializeDatabase(db: SQLiteDatabase): Promise<void> {
    await db.execAsync("PRAGMA foreign_keys = ON;");

    await db.execAsync(`
        CREATE TABLE IF NOT EXISTS shopping_plans (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            plan_date TEXT NOT NULL DEFAULT '',
            is_active INTEGER NOT NULL DEFAULT 1,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS shopping_plan_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            shopping_plan_id INTEGER NOT NULL,
            name TEXT NOT NULL,
            quantity REAL NOT NULL,
            unit TEXT NOT NULL,

            FOREIGN KEY (shopping_plan_id)
                REFERENCES shopping_plans(id)
                ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS receipts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            shopping_plan_id INTEGER,
            store_name TEXT NOT NULL,
            receipt_date TEXT NOT NULL,
            note TEXT,
            is_paid INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

            FOREIGN KEY (shopping_plan_id)
                REFERENCES shopping_plans(id)
                ON DELETE SET NULL
        );

        CREATE TABLE IF NOT EXISTS receipt_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            receipt_id INTEGER NOT NULL,
            name TEXT NOT NULL,
            quantity REAL NOT NULL,
            unit TEXT NOT NULL,
            unit_price REAL NOT NULL,

            FOREIGN KEY (receipt_id)
                REFERENCES receipts(id)
                ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_plan_items_plan_id
            ON shopping_plan_items(shopping_plan_id);

        CREATE INDEX IF NOT EXISTS idx_receipt_items_receipt_id
            ON receipt_items(receipt_id);
    `);

    const planColumns = await db.getAllAsync<{ name: string }>(
        "PRAGMA table_info(shopping_plans);",
    );

    if (!planColumns.some((column) => column.name === "plan_date")) {
        await db.execAsync(`
            ALTER TABLE shopping_plans
            ADD COLUMN plan_date TEXT NOT NULL DEFAULT '';
        `);

        await db.execAsync(`
            UPDATE shopping_plans
            SET plan_date = substr(created_at, 1, 10)
            WHERE plan_date = '';
        `);
    }

    if (!planColumns.some((column) => column.name === "is_active")) {
        await db.execAsync(`
            ALTER TABLE shopping_plans
            ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1;
        `);
    }

    const receiptColumns = await db.getAllAsync<{ name: string }>(
        "PRAGMA table_info(receipts);",
    );

    if (!receiptColumns.some((column) => column.name === "is_paid")) {
        await db.execAsync(`
            ALTER TABLE receipts
            ADD COLUMN is_paid INTEGER NOT NULL DEFAULT 0;
        `);
    }
    await db.execAsync(`
        UPDATE receipts
        SET receipt_date = substr(receipt_date, 9, 4) || '-' ||
            substr(receipt_date, 5, 2) || '-' || substr(receipt_date, 1, 2)
        WHERE receipt_date LIKE '__. __. ____.';
    `);
}
