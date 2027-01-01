// Calendar-only arithmetic: clamp to the last valid day of the target month.
function advanceRecurringDate(value, frequency) {
    const d = new Date(`${value}T00:00:00Z`);
    if (frequency === "weekly") {
        d.setUTCDate(d.getUTCDate() + 7);
    } else if (frequency === "monthly" || frequency === "yearly") {
        const day = d.getUTCDate();
        d.setUTCDate(1);
        d.setUTCMonth(d.getUTCMonth() + (frequency === "monthly" ? 1 : 12));
        const end = new Date(d);
        end.setUTCMonth(end.getUTCMonth() + 1, 0);
        d.setUTCDate(Math.min(day, end.getUTCDate()));
    } else {
        throw new Error("Invalid recurring expense frequency");
    }
    return d.toISOString().slice(0, 10);
}

module.exports = { advanceRecurringDate };
