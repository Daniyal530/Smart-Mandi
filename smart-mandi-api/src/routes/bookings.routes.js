import { Router } from 'express';
import db from '../db/index.js';
import { checkCapacity, bestAlternate, slotFor } from '../services/scheduling.service.js';
import { notify } from '../services/notification.service.js';
import { STEPS, PHOTO_REQUIRED_FOR } from '../services/status.constants.js';

const router = Router();
const get = () => db.load();
const active = s => !['accepted', 'payment_processing', 'paid'].includes(s);

router.post('/recommend', (req, res) => {
  const { center_id, date, quantity } = req.body;
  const data = get();
  const center = data.centers.find(c => c.id === Number(center_id));
  if (!center_id || !date || !quantity) return res.status(400).json({ error: 'center_id, date and quantity required' });
  if (!center) return res.status(404).json({ error: 'center not found' });

  const status = checkCapacity(center, date, quantity);
  if (status.canFit) return res.json({ available: true, center, slot_time: slotFor(center, date), ...status });

  res.json({
    available: false,
    requested: { center, ...status },
    recommended: bestAlternate(data.centers, date, quantity, center.id)
  });
});

router.post('/', (req, res) => {
  const { farmer_id, center_id, crop, quantity, date, is_walk_in } = req.body;
  if (!farmer_id || !center_id || !crop || !quantity || !date) return res.status(400).json({ error: 'farmer_id, center_id, crop, quantity, date required' });

  const data = get();
  const center = data.centers.find(c => c.id === Number(center_id));
  const farmer = data.farmers.find(f => f.id === Number(farmer_id));
  if (!center) return res.status(404).json({ error: 'center not found' });
  if (!farmer) return res.status(404).json({ error: 'farmer not found' });

  const duplicate = data.bookings.find(b => b.farmer_id === Number(farmer_id) && b.booking_date === date && active(b.status));
  if (duplicate) return res.status(409).json({ error: `active booking already exists: ${duplicate.token}` });

  const capacity = checkCapacity(center, date, quantity);
  if (!is_walk_in && !capacity.canFit) {
    return res.status(409).json({ error: 'center full for requested quantity', recommended: bestAlternate(data.centers, date, quantity, center.id) });
  }

  const id = data.next.booking++;
  const booking = {
    id,
    farmer_id: Number(farmer_id),
    center_id: Number(center_id),
    crop,
    quantity: Number(quantity),
    booking_date: date,
    slot_time: is_walk_in ? null : slotFor(center, date),
    is_walk_in: !!is_walk_in,
    token: `${center.code}-${id}`,
    status: 'slot_assigned',
    created_at: db.now()
  };

  data.bookings.push(booking);
  data.status_log.push(
    { id: data.next.log++, booking_id: id, status: 'registered', created_at: db.now() },
    { id: data.next.log++, booking_id: id, status: 'slot_assigned', created_at: db.now() }
  );
  db.save(data);
  notify(id, `Your token is ${booking.token} for ${date} at ${center.name}.`);
  res.status(201).json(booking);
});

router.get('/token/:token', (req, res) => {
  const data = get();
  const b = data.bookings.find(x => x.token === req.params.token);
  if (!b) return res.status(404).json({ error: 'not found' });
  const ahead = data.bookings.filter(x => x.center_id === b.center_id && x.booking_date === b.booking_date && x.id < b.id && active(x.status)).length;
  const farmer = data.farmers.find(f => f.id === b.farmer_id);
  const center = data.centers.find(c => c.id === b.center_id);
  res.json({ ...b, farmer, center, farmers_ahead: ahead });
});

router.patch('/:id/status', (req, res) => {
  const { status, officer, photo_url } = req.body;
  const data = get();
  const b = data.bookings.find(x => x.id === Number(req.params.id));
  if (!b) return res.status(404).json({ error: 'not found' });

  const expected = STEPS[STEPS.indexOf(b.status) + 1];
  if (!expected || status !== expected) return res.status(400).json({ error: `expected next status "${expected || 'none'}"` });
  if (PHOTO_REQUIRED_FOR.has(status) && !photo_url) return res.status(400).json({ error: `capture evidence before moving to ${status.replaceAll('_', ' ')}` });

  b.status = status;
  data.status_log.push({ id: data.next.log++, booking_id: b.id, status, officer: officer || null, photo_url: photo_url || null, created_at: db.now() });
  db.save(data);
  notify(b.id, `Status update: ${status.replaceAll('_', ' ')}.`);
  res.json(b);
});

router.get('/audit-log', (req, res) => res.json(get().status_log));
export default router;
