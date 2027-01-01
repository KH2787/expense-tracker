// Shared financial validation (decimal currency, calendar dates, and integer IDs).
const validText = (value, max) => typeof value === "string" &&
    value.trim().length > 0 && value.trim().length <= max;
const validAmount = (value, allowZero = false) => {
    if (typeof value !== "string" && typeof value !== "number") return false;
    const text = String(value).trim();
    return /^\d+(\.\d{1,2})?$/.test(text) && Number(text) <= 99999999.99 &&
        (allowZero ? Number(text) >= 0 : Number(text) > 0);
};
const validDate = (value) => {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return false;
    const parsed = new Date(`${value}T00:00:00Z`);
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};
const validId = (id) => /^\d+$/.test(id) && Number(id) > 0 && Number(id) <= 2147483647;

module.exports = { validText, validAmount, validDate, validId };
