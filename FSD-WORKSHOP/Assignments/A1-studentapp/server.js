// Assignment 1: student registration form with Express, MongoDB and Mongoose
const express = require('express');
const mongoose = require('mongoose');
const path = require('path');

const PORT = process.env.PORT || 5003;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/StudentDB_A1';

const app = express();
app.use(express.urlencoded({ extended: false })); // reads HTML form data
app.use(express.static(path.join(__dirname, 'public')));

const studentSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true },
  rollno: { type: Number, required: true },
});
const Student = mongoose.model('Student', studentSchema);

app.post('/add-student', async (req, res) => {
  try {
    const { name, email, rollno } = req.body ?? {};
    await Student.create({ name, email, rollno });
    res.status(201).send('Student saved successfully! <a href="/">Add another</a>');
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).send('Please fill in every field correctly.');
    }
    console.error(err);
    res.status(500).send('Error saving student');
  }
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
      console.log(`Server running at http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Could not connect to MongoDB:', err.message);
    process.exit(1);
  });
