import { Router } from 'express';
import { Student } from './student.model.js';

const PAGE_SIZE = 10;
const router = Router();

function pickFields(body) {
  const { rollNo, name, email, branch, semester, cgpa } = body ?? {};
  return { rollNo, name, email, branch, semester, cgpa };
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

router.get('/', async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const filter = {};

  // Only accept plain strings, so query objects cannot reach MongoDB
  if (typeof req.query.branch === 'string' && req.query.branch) {
    filter.branch = req.query.branch;
  }
  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const pattern = new RegExp(escapeRegex(req.query.search.trim()), 'i');
    filter.$or = [{ name: pattern }, { rollNo: pattern }, { email: pattern }];
  }

  const [students, total] = await Promise.all([
    Student.find(filter).sort({ rollNo: 1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE),
    Student.countDocuments(filter),
  ]);
  res.json({ students, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) });
});

router.get('/stats', async (req, res) => {
  const branches = await Student.aggregate([
    { $group: { _id: '$branch', count: { $sum: 1 }, averageCgpa: { $avg: '$cgpa' } } },
    { $sort: { count: -1, _id: 1 } },
    { $project: { _id: 0, branch: '$_id', count: 1, averageCgpa: { $round: ['$averageCgpa', 2] } } },
  ]);
  res.json(branches);
});

router.get('/:id', async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) return res.status(404).json({ message: 'Student not found' });
  res.json(student);
});

router.post('/', async (req, res) => {
  res.status(201).json(await Student.create(pickFields(req.body)));
});

router.put('/:id', async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) return res.status(404).json({ message: 'Student not found' });
  student.set(pickFields(req.body));
  res.json(await student.save());
});

router.delete('/:id', async (req, res) => {
  const student = await Student.findByIdAndDelete(req.params.id);
  if (!student) return res.status(404).json({ message: 'Student not found' });
  res.json({ message: 'Student deleted' });
});

export default router;
