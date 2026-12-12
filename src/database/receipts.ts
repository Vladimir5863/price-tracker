import type { SQLiteDatabase } from "expo-sqlite";

export type ReceiptItem = {
    id: number;
    receipt_id: number;
    name: string;
    quantity: number;
    unit: string;
    unit_price: number;
};

export type Receipt = {
    id: number;
    shopping_plan_id: number | null;
    store_name: string;
    receipt_date: string;
    note: string | null;
    created_at: string;
    is_paid: number;
    item_count: number;
    total: number;
};

export type NewReceiptItem = {
    name: string;
    quantity: number;
    unit: string;
    unit_price: number;
};

export type UpdateReceiptData = {
    store_name: string;
    receipt_date: string;
    note: string;
};

export async function getReceipts(
    db: SQLiteDatabase,
    isPaid: boolean | null,
): Promise<Receipt[]> {
    return db.getAllAsync<Receipt>(
        `
        SELECT
            r.id,
            r.shopping_plan_id,
            r.store_name,
            r.receipt_date,
            r.note,
            r.created_at,
            r.is_paid,
            COUNT(ri.id) AS item_count,
            COALESCE(SUM(ri.quantity * ri.unit_price), 0) AS total
        FROM receipts r
        LEFT JOIN receipt_items ri
            ON ri.receipt_id = r.id
        WHERE (? IS NULL OR r.is_paid = ?)
        GROUP BY r.id
        ORDER BY r.receipt_date DESC, r.id DESC;
        `,
        [
            isPaid === null ? null : Number(isPaid),
            isPaid === null ? null : Number(isPaid),
        ],
    );
}

export async function getReceiptById(
    db: SQLiteDatabase,
    receiptId: number,
): Promise<Receipt | null> {
    return db.getFirstAsync<Receipt>(
        `
        SELECT
            r.id,
            r.shopping_plan_id,
            r.store_name,
            r.receipt_date,
            r.note,
            r.created_at,
            r.is_paid,
            COUNT(ri.id) AS item_count,
            COALESCE(SUM(ri.quantity * ri.unit_price), 0) AS total
        FROM receipts r
        LEFT JOIN receipt_items ri
            ON ri.receipt_id = r.id
        WHERE r.id = ?
        GROUP BY r.id;
        `,
        [receiptId],
    );
}

export async function getReceiptItems(
    db: SQLiteDatabase,
    receiptId: number,
): Promise<ReceiptItem[]> {
    return db.getAllAsync<ReceiptItem>(
        `
        SELECT *
        FROM receipt_items
        WHERE receipt_id = ?
        ORDER BY id ASC;
        `,
        [receiptId],
    );
}

export async function createReceipt(
    db: SQLiteDatabase,
    storeName: string,
    date: string,
    note: string,
    items: NewReceiptItem[],
    planId: number | null = null,
): Promise<number> {
    let receiptId = 0;

    await db.withTransactionAsync(async () => {
        const result = await db.runAsync(
            `
            INSERT INTO receipts
                (store_name, receipt_date, note, shopping_plan_id)
            VALUES (?, ?, ?, ?);
            `,
            [storeName.trim(), date.trim(), note.trim() || null, planId],
        );

        receiptId = result.lastInsertRowId;

        for (const item of items) {
            await db.runAsync(
                `
                INSERT INTO receipt_items
                    (receipt_id, name, quantity, unit, unit_price)
                VALUES (?, ?, ?, ?, ?);
                `,
                [
                    receiptId,
                    item.name.trim(),
                    item.quantity,
                    item.unit.trim(),
                    item.unit_price,
                ],
            );
        }
    });

    return receiptId;
}

export async function addReceiptItem(
    db: SQLiteDatabase,
    receiptId: number,
    item: NewReceiptItem,
): Promise<void> {
    await db.runAsync(
        `
        INSERT INTO receipt_items
            (receipt_id, name, quantity, unit, unit_price)
        VALUES (?, ?, ?, ?, ?);
        `,
        [
            receiptId,
            item.name.trim(),
            item.quantity,
            item.unit.trim(),
            item.unit_price,
        ],
    );
}

export async function updateReceipt(
    db: SQLiteDatabase,
    receiptId: number,
    data: UpdateReceiptData,
): Promise<void> {
    await db.runAsync(
        `
        UPDATE receipts
        SET store_name = ?, receipt_date = ?, note = ?
        WHERE id = ?;
        `,
        [
            data.store_name.trim(),
            data.receipt_date.trim(),
            data.note.trim() || null,
            receiptId,
        ],
    );
}

export async function updateReceiptItem(
    db: SQLiteDatabase,
    itemId: number,
    item: NewReceiptItem,
): Promise<void> {
    await db.runAsync(
        `
        UPDATE receipt_items
        SET name = ?, quantity = ?, unit = ?, unit_price = ?
        WHERE id = ?;
        `,
        [
            item.name.trim(),
            item.quantity,
            item.unit.trim(),
            item.unit_price,
            itemId,
        ],
    );
}

export async function deleteReceiptItem(
    db: SQLiteDatabase,
    itemId: number,
): Promise<void> {
    await db.runAsync("DELETE FROM receipt_items WHERE id = ?;", [itemId]);
}

export async function updateReceiptStatus(
    db: SQLiteDatabase,
    receiptId: number,
    isPaid: boolean,
): Promise<void> {
    await db.runAsync("UPDATE receipts SET is_paid = ? WHERE id = ?;", [
        isPaid ? 1 : 0,
        receiptId,
    ]);
}

export async function deleteReceipt(
    db: SQLiteDatabase,
    receiptId: number,
): Promise<void> {
    await db.runAsync("DELETE FROM receipts WHERE id = ?;", [receiptId]);
}

export async function linkReceiptToPlan(
    db: SQLiteDatabase,
    receiptId: number,
    planId: number,
): Promise<void> {
    await db.runAsync(
        "UPDATE receipts SET shopping_plan_id = ? WHERE id = ? AND shopping_plan_id IS NULL;",
        [planId, receiptId],
    );
}
