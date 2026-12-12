import type { TransferExport } from "@/database/transfer";
import {
    exportAllData,
    exportPlan,
    exportReceipt,
    importAllData,
    importPlan,
    importReceipt,
    parseTransferFile,
} from "@/database/transfer";

import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";

import type { ShoppingPlan } from "@/database/plans";
import type { Receipt } from "@/database/receipts";
import type { SQLiteDatabase } from "expo-sqlite";

const shareFile = async (data: TransferExport, fileName: string) => {
    const directory = FileSystem.cacheDirectory;

    if (!directory) {
        throw new Error("Direktorijum za čuvanje datoteka nije dostupan.");
    }

    const fileUri = `${directory}${fileName}`;

    await FileSystem.writeAsStringAsync(fileUri, JSON.stringify(data, null, 2));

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

export const exportAllToFile = async (db: SQLiteDatabase) => {
    const data = await exportAllData(db);
    const date = new Date().toISOString().slice(0, 10);

    await shareFile(data, `price-tracker-${date}.json`);
};

export const exportPlanToFile = async (
    db: SQLiteDatabase,
    plan: ShoppingPlan,
) => {
    const data = await exportPlan(db, plan.id);

    await shareFile(data, `plan-${plan.id}.json`);
};

export const exportReceiptToFile = async (
    db: SQLiteDatabase,
    receipt: Receipt,
) => {
    const data = await exportReceipt(db, receipt.id);

    await shareFile(data, `racun-${receipt.id}.json`);
};

export type ImportResult = {
    message: string;
};

export const importFromFile = async (
    db: SQLiteDatabase,
): Promise<ImportResult | null> => {
    const result = await DocumentPicker.getDocumentAsync({
        type: ["application/json", "text/json"],
        copyToCacheDirectory: true,
        multiple: false,
    });

    if (result.canceled || !result.assets.length) {
        return null;
    }

    const content = await FileSystem.readAsStringAsync(result.assets[0].uri, {
        encoding: FileSystem.EncodingType.UTF8,
    });

    const transfer = parseTransferFile(content);

    if (transfer.type === "all") {
        const imported = await importAllData(db, transfer);

        return {
            message: `Uspešno su dodati podaci:

Planova: ${imported.plans}
Stavki planova: ${imported.planItems}
Računa: ${imported.receipts}
Stavki računa: ${imported.receiptItems}`,
        };
    }

    if (transfer.type === "plan") {
        await importPlan(db, transfer);

        return {
            message: "Plan i njegove stavke su uspešno dodati.",
        };
    }

    await importReceipt(db, transfer);

    return {
        message: "Račun i njegove stavke su uspešno dodati.",
    };
};
