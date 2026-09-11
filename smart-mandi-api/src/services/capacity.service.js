export function dailyCapacity(c) { return Math.floor(c.stations * c.operating_minutes / c.avg_min_per_farmer); }
export function bookableSlots(c) { return Math.floor(dailyCapacity(c) * .85); }
