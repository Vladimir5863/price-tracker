import type { SQLiteDatabase } from "expo-sqlite";

type ShoppingPlanExport = {
    name: string;
    plan_date: string;
    is_active: number;
    created_at: string;
    items: {
        name: string;
        quantity: number;
        unit: string;
    }[];
};

type ReceiptExportData = {
    store_name: string;
    receipt_date: string;
    note: string | null;
    is_paid: number;
    created_at: string;
    linked_plan: {
        name: string;
        plan_date: string;
    } | null;
    items: {
        name: string;
        quantity: number;
        unit: string;
        unit_price: number;
    }[];
};

export type AllDataExport = {
    format: "price-tracker";
    version: 1;
    type: "all";
    exported_at: string;
    data: {
        shopping_plans: ShoppingPlanExport[];
        receipts: ReceiptExportData[];
    };
};

export type PlanExport = {
    format: "price-tracker";
    version: 1;
    type: "plan";
    exported_at: string;
    data: {
        plan: Omit<ShoppingPlanExport, "items">;
        items: ShoppingPlanExport["items"];
    };
};

export type ReceiptExport = {
    format: "price-tracker";
    version: 1;
    type: "receipt";
    exported_at: string;
    data: {
        receipt: Omit<ReceiptExportData, "linked_plan" | "items">;
        linked_plan: ReceiptExportData["linked_plan"];
        items: ReceiptExportData["items"];
    };
};

export type TransferExport = AllDataExport | PlanExport | ReceiptExport;

export type ImportMode = "merge" | "replace";

export type ImportResult = {
    plans: number;
    planItems: number;
    receipts: number;
    receiptItems: number;
};

function createEmptyResult(): ImportResult {
    return {
        plans: 0,
        planItems: 0,
        receipts: 0,
        receiptItems: 0,
    };
}

function validateTransfer(value: unknown): asserts value is TransferExport {
    if (!value || typeof value !== "object") {
        throw new Error("JSON fajl nije ispravan.");
    }

    const file = value as Record<string, unknown>;

    if (
        file.format !== "price-tracker" ||
        file.version !== 1 ||
        !["all", "plan", "receipt"].includes(String(file.type)) ||
        !file.data ||
        typeof file.data !== "object"
    ) {
        throw new Error("Nepoznat ili neispravan format fajla.");
    }

    const data = file.data as Record<string, unknown>;

    if (file.type === "all") {
        if (
            !Array.isArray(data.shopping_plans) ||
            !Array.isArray(data.receipts)
        ) {
            throw new Error("JSON fajl ne sadrži sve potrebne podatke.");
        }
    }

    if (file.type === "plan") {
        if (
            !data.plan ||
            typeof data.plan !== "object" ||
            !Array.isArray(data.items)
        ) {
            throw new Error("Podaci o planu nisu ispravni.");
        }
    }

    if (file.type === "receipt") {
        if (
            !data.receipt ||
            typeof data.receipt !== "object" ||
            !Array.isArray(data.items)
        ) {
            throw new Error("Podaci o računu nisu ispravni.");
        }
    }
}

export function parseTransferFile(json: string): TransferExport {
    let parsed: unknown;

    try {
        parsed = JSON.parse(json);
    } catch {
        throw new Error("Fajl ne sadrži ispravan JSON.");
    }

    validateTransfer(parsed);

    return parsed;
}

export async function exportAllData(
    db: SQLiteDatabase,
): Promise<AllDataExport> {
    const plans = await db.getAllAsync<{
        id: number;
        name: string;
        plan_date: string;
        is_active: number;
        created_at: string;
    }>("SELECT * FROM shopping_plans ORDER BY id ASC;");

    const shopping_plans: ShoppingPlanExport[] = [];

    for (const plan of plans) {
        const items = await db.getAllAsync<{
            name: string;
            quantity: number;
            unit: string;
        }>(
            `
            SELECT name, quantity, unit
            FROM shopping_plan_items
            WHERE shopping_plan_id = ?
            ORDER BY id ASC;
            `,
            [plan.id],
        );

        shopping_plans.push({
            name: plan.name,
            plan_date: plan.plan_date,
            is_active: plan.is_active,
            created_at: plan.created_at,
            items,
        });
    }

    const receipts = await db.getAllAsync<{
        id: number;
        shopping_plan_id: number | null;
        store_name: string;
        receipt_date: string;
        note: string | null;
        is_paid: number;
        created_at: string;
    }>("SELECT * FROM receipts ORDER BY id ASC;");

    const exportedReceipts: ReceiptExportData[] = [];

    for (const receipt of receipts) {
        let linked_plan: ReceiptExportData["linked_plan"] = null;

        if (receipt.shopping_plan_id !== null) {
            linked_plan =
                (await db.getFirstAsync<{
                    name: string;
                    plan_date: string;
                }>(
                    `
                    SELECT name, plan_date
                    FROM shopping_plans
                    WHERE id = ?;
                    `,
                    [receipt.shopping_plan_id],
                )) ?? null;
        }

        const items = await db.getAllAsync<{
            name: string;
            quantity: number;
            unit: string;
            unit_price: number;
        }>(
            `
            SELECT name, quantity, unit, unit_price
            FROM receipt_items
            WHERE receipt_id = ?
            ORDER BY id ASC;
            `,
            [receipt.id],
        );

        exportedReceipts.push({
            store_name: receipt.store_name,
            receipt_date: receipt.receipt_date,
            note: receipt.note,
            is_paid: receipt.is_paid,
            created_at: receipt.created_at,
            linked_plan,
            items,
        });
    }

    return {
        format: "price-tracker",
        version: 1,
        type: "all",
        exported_at: new Date().toISOString(),
        data: {
            shopping_plans,
            receipts: exportedReceipts,
        },
    };
}

export async function exportPlan(
    db: SQLiteDatabase,
    planId: number,
): Promise<PlanExport> {
    const plan = await db.getFirstAsync<{
        name: string;
        plan_date: string;
        is_active: number;
        created_at: string;
    }>(
        `
        SELECT name, plan_date, is_active, created_at
        FROM shopping_plans
        WHERE id = ?;
        `,
        [planId],
    );

    if (!plan) {
        throw new Error("Plan nije pronađen.");
    }

    const items = await db.getAllAsync<{
        name: string;
        quantity: number;
        unit: string;
    }>(
        `
        SELECT name, quantity, unit
        FROM shopping_plan_items
        WHERE shopping_plan_id = ?
        ORDER BY id ASC;
        `,
        [planId],
    );

    return {
        format: "price-tracker",
        version: 1,
        type: "plan",
        exported_at: new Date().toISOString(),
        data: {
            plan,
            items,
        },
    };
}

export async function exportReceipt(
    db: SQLiteDatabase,
    receiptId: number,
): Promise<ReceiptExport> {
    const receipt = await db.getFirstAsync<{
        id: number;
        shopping_plan_id: number | null;
        store_name: string;
        receipt_date: string;
        note: string | null;
        is_paid: number;
        created_at: string;
    }>("SELECT * FROM receipts WHERE id = ?;", [receiptId]);

    if (!receipt) {
        throw new Error("Račun nije pronađen.");
    }

    const items = await db.getAllAsync<{
        name: string;
        quantity: number;
        unit: string;
        unit_price: number;
    }>(
        `
        SELECT name, quantity, unit, unit_price
        FROM receipt_items
        WHERE receipt_id = ?
        ORDER BY id ASC;
        `,
        [receiptId],
    );

    let linked_plan: ReceiptExportData["linked_plan"] = null;

    if (receipt.shopping_plan_id !== null) {
        linked_plan =
            (await db.getFirstAsync<{
                name: string;
                plan_date: string;
            }>(
                `
                SELECT name, plan_date
                FROM shopping_plans
                WHERE id = ?;
                `,
                [receipt.shopping_plan_id],
            )) ?? null;
    }

    return {
        format: "price-tracker",
        version: 1,
        type: "receipt",
        exported_at: new Date().toISOString(),
        data: {
            receipt: {
                store_name: receipt.store_name,
                receipt_date: receipt.receipt_date,
                note: receipt.note,
                is_paid: receipt.is_paid,
                created_at: receipt.created_at,
            },
            linked_plan,
            items,
        },
    };
}

export async function importAllData(
    db: SQLiteDatabase,
    file: AllDataExport,
    mode: ImportMode,
): Promise<ImportResult> {
    validateTransfer(file);

    if (file.type !== "all") {
        throw new Error("Ovaj fajl ne sadrži kompletan izvoz podataka.");
    }

    const result = createEmptyResult();

    await db.withTransactionAsync(async () => {
        if (mode === "replace") {
            await db.execAsync(`
                DELETE FROM receipt_items;
                DELETE FROM receipts;
                DELETE FROM shopping_plan_items;
                DELETE FROM shopping_plans;
            `);
        }

        const importedPlans: {
            name: string;
            plan_date: string;
            id: number;
        }[] = [];

        // Import plans and their items.
        for (const plan of file.data.shopping_plans) {
            const insert = await db.runAsync(
                `
                INSERT INTO shopping_plans
                    (name, plan_date, is_active, created_at)
                VALUES (?, ?, ?, ?);
                `,
                [plan.name, plan.plan_date, plan.is_active, plan.created_at],
            );

            const newPlanId = insert.lastInsertRowId;

            importedPlans.push({
                name: plan.name,
                plan_date: plan.plan_date,
                id: newPlanId,
            });

            result.plans++;

            for (const item of plan.items) {
                await db.runAsync(
                    `
                    INSERT INTO shopping_plan_items
                        (shopping_plan_id, name, quantity, unit)
                    VALUES (?, ?, ?, ?);
                    `,
                    [newPlanId, item.name, item.quantity, item.unit],
                );

                result.planItems++;
            }
        }

        // Import receipts and their items.
        for (const receipt of file.data.receipts) {
            let shoppingPlanId: number | null = null;

            if (receipt.linked_plan) {
                const matchingPlans = importedPlans.filter(
                    (plan) =>
                        plan.name === receipt.linked_plan?.name &&
                        plan.plan_date === receipt.linked_plan?.plan_date,
                );

                if (matchingPlans.length === 1) {
                    shoppingPlanId = matchingPlans[0].id;
                } else if (matchingPlans.length === 0) {
                    const existingPlans = await db.getAllAsync<{
                        id: number;
                    }>(
                        `
                        SELECT id
                        FROM shopping_plans
                        WHERE name = ? AND plan_date = ?;
                        `,
                        [
                            receipt.linked_plan.name,
                            receipt.linked_plan.plan_date,
                        ],
                    );

                    if (existingPlans.length === 1) {
                        shoppingPlanId = existingPlans[0].id;
                    }
                }
            }

            const insert = await db.runAsync(
                `
                INSERT INTO receipts
                    (
                        shopping_plan_id,
                        store_name,
                        receipt_date,
                        note,
                        is_paid,
                        created_at
                    )
                VALUES (?, ?, ?, ?, ?, ?);
                `,
                [
                    shoppingPlanId,
                    receipt.store_name,
                    receipt.receipt_date,
                    receipt.note,
                    receipt.is_paid,
                    receipt.created_at,
                ],
            );

            const newReceiptId = insert.lastInsertRowId;

            result.receipts++;

            for (const item of receipt.items) {
                await db.runAsync(
                    `
                    INSERT INTO receipt_items
                        (receipt_id, name, quantity, unit, unit_price)
                    VALUES (?, ?, ?, ?, ?);
                    `,
                    [
                        newReceiptId,
                        item.name,
                        item.quantity,
                        item.unit,
                        item.unit_price,
                    ],
                );

                result.receiptItems++;
            }
        }
    });

    return result;
}

export async function importPlan(
    db: SQLiteDatabase,
    file: PlanExport,
): Promise<number> {
    validateTransfer(file);

    if (file.type !== "plan") {
        throw new Error("Izabrani fajl ne sadrži plan.");
    }

    let newPlanId = 0;

    await db.withTransactionAsync(async () => {
        const plan = file.data.plan;

        const insert = await db.runAsync(
            `
            INSERT INTO shopping_plans
                (name, plan_date, is_active, created_at)
            VALUES (?, ?, ?, ?);
            `,
            [plan.name, plan.plan_date, plan.is_active, plan.created_at],
        );

        newPlanId = insert.lastInsertRowId;

        for (const item of file.data.items) {
            await db.runAsync(
                `
                INSERT INTO shopping_plan_items
                    (shopping_plan_id, name, quantity, unit)
                VALUES (?, ?, ?, ?);
                `,
                [newPlanId, item.name, item.quantity, item.unit],
            );
        }
    });

    return newPlanId;
}

export async function importReceipt(
    db: SQLiteDatabase,
    file: ReceiptExport,
): Promise<number> {
    validateTransfer(file);

    if (file.type !== "receipt") {
        throw new Error("Izabrani fajl ne sadrži račun.");
    }

    let newReceiptId = 0;

    await db.withTransactionAsync(async () => {
        const receipt = file.data.receipt;
        let shoppingPlanId: number | null = null;

        if (file.data.linked_plan) {
            const matchingPlans = await db.getAllAsync<{ id: number }>(
                `
                SELECT id
                FROM shopping_plans
                WHERE name = ? AND plan_date = ?;
                `,
                [file.data.linked_plan.name, file.data.linked_plan.plan_date],
            );

            // Link only when there is exactly one matching plan.
            if (matchingPlans.length === 1) {
                shoppingPlanId = matchingPlans[0].id;
            }
        }

        const insert = await db.runAsync(
            `
            INSERT INTO receipts
                (
                    shopping_plan_id,
                    store_name,
                    receipt_date,
                    note,
                    is_paid,
                    created_at
                )
            VALUES (?, ?, ?, ?, ?, ?);
            `,
            [
                shoppingPlanId,
                receipt.store_name,
                receipt.receipt_date,
                receipt.note,
                receipt.is_paid,
                receipt.created_at,
            ],
        );

        newReceiptId = insert.lastInsertRowId;

        for (const item of file.data.items) {
            await db.runAsync(
                `
                INSERT INTO receipt_items
                    (receipt_id, name, quantity, unit, unit_price)
                VALUES (?, ?, ?, ?, ?);
                `,
                [
                    newReceiptId,
                    item.name,
                    item.quantity,
                    item.unit,
                    item.unit_price,
                ],
            );
        }
    });

    return newReceiptId;
}
