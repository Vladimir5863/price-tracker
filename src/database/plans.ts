import type { SQLiteDatabase } from "expo-sqlite";

export type ShoppingPlanItem = {
    id: number;
    shopping_plan_id: number;
    name: string;
    quantity: number;
    unit: string;
};

export type ShoppingPlan = {
    id: number;
    name: string;
    plan_date: string;
    created_at: string;
    item_count: number;
    is_active: number;
};

export type NewShoppingPlanItem = {
    name: string;
    quantity: number;
    unit: string;
};

export async function getPlans(
    db: SQLiteDatabase,
    isActive: boolean | null,
): Promise<ShoppingPlan[]> {
    return db.getAllAsync<ShoppingPlan>(
        `
        SELECT
            p.id,
            p.name,
            p.plan_date,
            p.created_at,
            p.is_active,
            COUNT(i.id) AS item_count
        FROM shopping_plans p
        LEFT JOIN shopping_plan_items i
            ON i.shopping_plan_id = p.id
        WHERE (? IS NULL OR p.is_active = ?)
        GROUP BY p.id
        ORDER BY p.plan_date DESC, p.id DESC;
        `,
        [
            isActive === null ? null : Number(isActive),
            isActive === null ? null : Number(isActive),
        ],
    );
}

export type PlanDetails = {
    id: number;
    name: string;
    plan_date: string;
};

export async function getPlanDetails(
    db: SQLiteDatabase,
    planId: number,
): Promise<PlanDetails | null> {
    return db.getFirstAsync<PlanDetails>(
        `SELECT id, name, plan_date
         FROM shopping_plans
         WHERE id = ?;`,
        [planId],
    );
}

export async function getPlanById(
    db: SQLiteDatabase,
    planId: number,
): Promise<ShoppingPlanItem[]> {
    return db.getAllAsync<ShoppingPlanItem>(
        `
        SELECT *
        FROM shopping_plan_items
        WHERE shopping_plan_id = ?
        ORDER BY id ASC;
        `,
        [planId],
    );
}

export async function createPlan(
    db: SQLiteDatabase,
    name: string,
    planDate: string,
    items: NewShoppingPlanItem[],
): Promise<number> {
    let planId = 0;

    await db.withTransactionAsync(async () => {
        const result = await db.runAsync(
            `
            INSERT INTO shopping_plans (name, plan_date)
            VALUES (?, ?);
            `,
            [name.trim(), planDate],
        );

        planId = result.lastInsertRowId;

        for (const item of items) {
            await db.runAsync(
                `
                INSERT INTO shopping_plan_items
                    (shopping_plan_id, name, quantity, unit)
                VALUES (?, ?, ?, ?);
                `,
                [planId, item.name.trim(), item.quantity, item.unit.trim()],
            );
        }
    });

    return planId;
}

export async function addPlanItem(
    db: SQLiteDatabase,
    planId: number,
    item: NewShoppingPlanItem,
): Promise<void> {
    await db.runAsync(
        `
        INSERT INTO shopping_plan_items
            (shopping_plan_id, name, quantity, unit)
        VALUES (?, ?, ?, ?);
        `,
        [planId, item.name.trim(), item.quantity, item.unit.trim()],
    );
}

export async function updatePlanItem(
    db: SQLiteDatabase,
    itemId: number,
    item: NewShoppingPlanItem,
): Promise<void> {
    await db.runAsync(
        `
        UPDATE shopping_plan_items
        SET name = ?, quantity = ?, unit = ?
        WHERE id = ?;
        `,
        [item.name.trim(), item.quantity, item.unit.trim(), itemId],
    );
}

export async function deletePlanItem(
    db: SQLiteDatabase,
    itemId: number,
): Promise<void> {
    await db.runAsync("DELETE FROM shopping_plan_items WHERE id = ?;", [
        itemId,
    ]);
}

export async function updatePlanStatus(
    db: SQLiteDatabase,
    planId: number,
    isActive: boolean,
): Promise<void> {
    await db.runAsync("UPDATE shopping_plans SET is_active = ? WHERE id = ?;", [
        isActive ? 1 : 0,
        planId,
    ]);
}

export async function deletePlan(
    db: SQLiteDatabase,
    planId: number,
): Promise<void> {
    await db.runAsync("DELETE FROM shopping_plans WHERE id = ?;", [planId]);
}
