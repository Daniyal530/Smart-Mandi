import db from '../src/db/index.js';

const data = db.emptyDb();
const today = new Date().toISOString().slice(0, 10);
const farmers = [
  ['9822011111', 'Ganesh Shinde', 'Nanded'],
  ['9822022222', 'Sunita Kale', 'Parbhani'],
  ['9822033333', 'Vikram Jadhav', 'Nanded']
];

for (const [mobile, name, village] of farmers) {
  data.farmers.push({ id: data.next.farmer++, mobile, name, village, created_at: db.now() });
}

for (let i = 0; i < 12; i++) {
  const id = data.next.booking++;
  data.bookings.push({ id, farmer_id: 1, center_id: 1, crop: 'Onion', quantity: 15, booking_date: today, slot_time: `${String(9 + Math.floor(i * 16 / 60)).padStart(2, '0')}:${String((i * 16) % 60).padStart(2, '0')}`, is_walk_in: false, token: `NND-${id}`, status: i < 3 ? 'arrived' : 'slot_assigned', created_at: db.now() });
}

for (const [farmer_id, center_id, crop, quantity, status] of [
  [3, 1, 'Cotton', 22, 'graded']
]) {
  const id = data.next.booking++;
  data.bookings.push({ id, farmer_id, center_id, crop, quantity, booking_date: today, slot_time: center_id === 1 ? '12:30' : '09:00', is_walk_in: false, token: `${center_id === 1 ? 'NND' : 'PRB'}-${id}`, status, created_at: db.now() });
}

data.status_log = data.bookings.flatMap(b => [
  { id: data.next.log++, booking_id: b.id, status: 'registered', created_at: db.now() },
  { id: data.next.log++, booking_id: b.id, status: b.status === 'slot_assigned' ? 'slot_assigned' : b.status, created_at: db.now() }
]);

db.save(data);
console.log(`Seeded ${farmers.length} farmers and ${data.bookings.length} demo bookings on ${today}.`);
