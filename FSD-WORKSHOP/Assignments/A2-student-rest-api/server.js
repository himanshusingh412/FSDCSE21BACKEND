// Assignment 2: RESTful CRUD API with Express and MongoDB
const express = require('express');
const mongoose = require('mongoose');

const PORT = process.env.PORT || 5004;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/StudentDB_A2';

const app = express();
app.use(express.json());

const studentSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  rollno: { type: Number, required: true },
});
const Student = mongoose.model('Student', studentSchema);

// CREATE
app.post('/students', async (req, res) => {
  const { name, email, rollno } = req.body ?? {};
  res.status(201).json(await Student.create({ name, email, rollno }));
});

// READ ALL
app.get('/students', async (req, res) => {
  res.json(await Student.find());
});

// READ ONE
app.get('/students/:id', async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) return res.status(404).json({ message: 'Student not found' });
  res.json(student);
});

// UPDATE
app.put('/students/:id', async (req, res) => {
  const { name, email, rollno } = req.body ?? {};
  const student = await Student.findByIdAndUpdate(
    req.params.id,
    { name, email, rollno },
    { returnDocument: 'after', runValidators: true }
  );
  if (!student) return res.status(404).json({ message: 'Student not found' });
  res.json(student);
});

// DELETE
app.delete('/students/:id', async (req, res) => {
  const student = await Student.findByIdAndDelete(req.params.id);
  if (!student) return res.status(404).json({ message: 'Student not found' });
  res.json({ message: 'Student deleted successfully' });
});

// Express 5 passes errors from async routes to this handler
app.use((err, req, res, next) => {
  if (err.name === 'CastError' && err.path === '_id') {
    return res.status(400).json({ message: 'Invalid student ID' });
  }
  if (err.name === 'ValidationError' || err.name === 'CastError') {
    return res.status(400).json({ message: err.message });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON body' });
  }
  console.error(err);
  res.status(500).json({ message: 'Something went wrong' });
});

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log('MongoDB connected');
    app.listen(PORT, (err) => {
      if (err) {
        console.error(`Could not start on port ${PORT}: ${err.message}`);
        process.exit(1);
      }
      console.log(`API running at http://localhost:${PORT}/students`);
    });
  })
  .catch((err) => {
    console.error('Could not connect to MongoDB:', err.message);
    process.exit(1);
  });
