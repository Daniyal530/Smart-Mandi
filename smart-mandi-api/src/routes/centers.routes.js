import { Router } from 'express';
import db from '../db/index.js';
import { dailyCapacity, bookableSlots } from '../services/capacity.service.js';
import { checkCapacity } from '../services/scheduling.service.js';
const router = Router();
router.get('/', (req, res) => { const data = db.load(), date = new Date().toISOString().slice(0,10); res.json(data.centers.map(c => ({ ...c, daily_capacity: dailyCapacity(c), bookable: bookableSlots(c), booked: checkCapacity(c, date).booked }))); });
router.get('/:id', (req, res) => {
  const c = db.load().centers.find(x => x.id === Number(req.params.id));
  c ? res.json({ ...c, daily_capacity: dailyCapacity(c) }) : res.status(404).json({ error: 'not found' });
});
router.get('/:id/queue', (req, res) => {
  if (!req.query.date) return res.status(400).json({ error: 'date query param required' });
  const data = db.load();
  const queue = data.bookings.filter(b => b.center_id === Number(req.params.id) && b.booking_date === req.query.date && !['accepted','payment_processing','paid'].includes(b.status)).sort((a,b) => a.id-b.id).map(b => ({ ...b, farmer_name: data.farmers.find(f => f.id === b.farmer_id)?.name, mobile: data.farmers.find(f => f.id === b.farmer_id)?.mobile }));
  res.json(queue);
});
export default router;
