import type { ShoppingPlanItem } from "@/database/plans";
import type { SQLiteDatabase } from "expo-sqlite";

// proizvodi iz plana koji još nisu ni na jednom računu vezanom za taj plan
export function getRemainingPlanItems(db: SQLiteDatabase, planId: number) {
    return db.getAllAsync<ShoppingPlanItem>(
        `SELECT p.*
         FROM shopping_plan_items p
         WHERE p.shopping_plan_id = ?
           AND NOT EXISTS (
               SELECT 1
               FROM receipt_items ri
               JOIN receipts r ON r.id = ri.receipt_id
               WHERE r.shopping_plan_id = p.shopping_plan_id
                 AND LOWER(TRIM(ri.name)) = LOWER(TRIM(p.name))
           )
         ORDER BY p.id;`,
        [planId],
    );
}

export function getOpenPlanIds(db: SQLiteDatabase) {
    return db.getAllAsync<{ id: number }>(`
        SELECT DISTINCT p.shopping_plan_id AS id
        FROM shopping_plan_items p
        WHERE NOT EXISTS (
            SELECT 1
            FROM receipt_items ri
            JOIN receipts r ON r.id = ri.receipt_id
            WHERE r.shopping_plan_id = p.shopping_plan_id
              AND LOWER(TRIM(ri.name)) = LOWER(TRIM(p.name))
        );
    `);
}
