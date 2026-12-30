const express = require('express');
const Student = require('./student.model');

const router = express.Router();

router.post('/', async (req, res) => {
  const { name, age, branch } = req.body ?? {};
  res.status(201).json(await Student.create({ name, age, branch }));
});

router.get('/', async (req, res) => {
  res.json(await Student.find());
});

router.put('/:id', async (req, res) => {
  const { name, age, branch } = req.body ?? {};
  const student = await Student.findByIdAndUpdate(
    req.params.id,
    { name, age, branch },
    { returnDocument: 'after', runValidators: true }
  );
  if (!student) return res.status(404).json({ message: 'Student not found' });
  res.json(student);
});

router.delete('/:id', async (req, res) => {
  const student = await Student.findByIdAndDelete(req.params.id);
  if (!student) return res.status(404).json({ message: 'Student not found' });
  res.json({ message: 'Student deleted' });
});

module.exports = router;
