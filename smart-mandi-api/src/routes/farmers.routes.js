import { Router } from 'express';
import db from '../db/index.js';
const router = Router();
router.post('/', (req, res) => {
  const { mobile, name, village } = req.body;
  if (!mobile || !name) return res.status(400).json({ error: 'mobile and name required' });
  const data = db.load(), existing = data.farmers.find(f => f.mobile === mobile);
  if (existing) return res.json(existing);
  const farmer = { id: data.next.farmer++, mobile, name, village: village || null, created_at: db.now() };
  data.farmers.push(farmer); db.save(data); res.status(201).json(farmer);
});
router.get('/:id', (req, res) => {
  const farmer = db.load().farmers.find(f => f.id === Number(req.params.id));
  farmer ? res.json(farmer) : res.status(404).json({ error: 'not found' });
});
export default router;
