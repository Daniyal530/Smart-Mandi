import db from '../db/index.js';
import { bookableSlots } from './capacity.service.js';

const OPEN_MINUTE = 9 * 60;

function bookedLoad(id, date, center) {
  const base = Math.max(1, center.avg_quintals_per_farmer || 15);
  return db.load().bookings
    .filter(b => b.center_id === id && b.booking_date === date && !b.is_walk_in)
    .reduce((sum, b) => sum + Math.max(1, Number(b.quantity) || base) / base, 0);
}

export function checkCapacity(center, date, quantity = 0) {
  const bookable = bookableSlots(center);
  const booked = bookedLoad(center.id, date, center);
  const requested = Math.max(0, Number(quantity) || 0) / Math.max(1, center.avg_quintals_per_farmer || 15);
  return {
    bookable,
    booked: Math.ceil(booked),
    remaining: Math.max(0, Math.floor(bookable - booked)),
    requested_quantity: Number(quantity) || 0,
    canFit: booked + requested <= bookable
  };
}

export function slotFor(center, date) {
  const data = db.load();
  const count = data.bookings.filter(b => b.center_id === center.id && b.booking_date === date && !b.is_walk_in).length;
  const minute = OPEN_MINUTE + count * Math.max(1, center.avg_min_per_farmer || 15);
  const hh = String(Math.floor(minute / 60) % 24).padStart(2, '0');
  const mm = String(minute % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function bestAlternate(centers, date, quantity = 0, excludeId = null) {
  return centers
    .filter(center => center.id !== Number(excludeId))
    .map(center => ({ center, slot_time: slotFor(center, date), ...checkCapacity(center, date, quantity) }))
    .filter(x => x.canFit)
    .sort((a, b) => b.remaining - a.remaining)[0] || null;
}
