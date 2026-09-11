import db from '../db/index.js';
export function notify(bookingId, message) {
  const data = db.load();
  data.notifications_log.push({ id: data.next.notification++, booking_id: bookingId, message, created_at: db.now() });
  db.save(data);
  console.log(`[SMS to booking ${bookingId}] ${message}`);
}
