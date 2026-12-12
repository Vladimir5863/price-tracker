import type { SQLiteDatabase } from "expo-sqlite";

export type SpendingRecord = {
    receipt_date: string;
    total: number;
};

export type Activity = {
    id: number;
    title: string;
    subtitle: string;
    date: string;
    type: "plan" | "receipt";
    status: number;
};

export type HomeStatistics = {
    plans: number;
    receipts: number;
};

export async function getHomeData(db: SQLiteDatabase) {
    const [records, planCount, receiptCount, activities] = await Promise.all([
        db.getAllAsync<SpendingRecord>(`
                            SELECT
                                r.receipt_date,
                                COALESCE(
                                    SUM(ri.quantity * ri.unit_price),
                                    0
                                ) AS total
                            FROM receipts r
                            LEFT JOIN receipt_items ri
                                ON ri.receipt_id = r.id
                            WHERE r.is_paid = 1
                            GROUP BY r.id, r.receipt_date;
                            `),
        db.getFirstAsync<{ count: number }>(`
                            SELECT COUNT(*) AS count
                            FROM shopping_plans;
                            `),
        db.getFirstAsync<{ count: number }>(`
                            SELECT COUNT(*) AS count
                            FROM receipts;
                            `),
        db.getAllAsync<Activity>(`
                            SELECT *
                            FROM (
                                SELECT
                                    id,
                                    name AS title,
                                    'Plan kupovine' AS subtitle,
                                    plan_date AS date,
                                    'plan' AS type,
                                    is_active AS status,
                                    created_at AS sort_date
                                FROM shopping_plans

                                UNION ALL

                                SELECT
                                    id,
                                    store_name AS title,
                                    'Račun' AS subtitle,
                                    receipt_date AS date,
                                    'receipt' AS type,
                                    is_paid AS status,
                                    created_at AS sort_date
                                FROM receipts
                            )
                            ORDER BY sort_date DESC, id DESC
                            LIMIT 5;
                            `),
    ]);

    return {
        records,
        activities,
        statistics: {
            plans: planCount?.count ?? 0,
            receipts: receiptCount?.count ?? 0,
        },
    };
}
