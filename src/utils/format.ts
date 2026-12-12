export const formatPrice = (value: number) =>
    value.toLocaleString("sr-RS", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });

export const parseNumber = (value: string) => Number(value.replace(",", "."));

const pad = (value: number) => String(value).padStart(2, "0");

// format za bazu: YYYY-MM-DD
export const toDatabaseDate = (date: Date) =>
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

// format za prikaz: DD.MM.YYYY.
export const toDisplayDate = (date: Date) =>
    `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()}.`;

export function parseReceiptDate(value: string): Date | null {
    if (!value) return null;

    // YYYY-MM-DD
    const isoMatch = value.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);

    if (isoMatch) {
        return new Date(
            Number(isoMatch[1]),
            Number(isoMatch[2]) - 1,
            Number(isoMatch[3]),
        );
    }

    // DD.MM.YYYY ili DD/MM/YYYY
    const localMatch = value.match(/^(\d{1,2})[./]\s*(\d{1,2})[./]\s*(\d{4})\.?$/);

    if (localMatch) {
        return new Date(
            Number(localMatch[3]),
            Number(localMatch[2]) - 1,
            Number(localMatch[1]),
        );
    }

    return null;
}

export function formatDate(value: string) {
    const date = parseReceiptDate(value);
    return date ? toDisplayDate(date) : value;
}

export function normalizeDate(value: string) {
    const date = parseReceiptDate(value);
    return date ? toDatabaseDate(date) : value;
}