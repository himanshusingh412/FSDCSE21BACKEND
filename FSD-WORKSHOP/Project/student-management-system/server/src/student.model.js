import mongoose from 'mongoose';

export const BRANCHES = ['CSE', 'IT', 'ECE', 'EEE', 'ME', 'CE'];

const studentSchema = new mongoose.Schema(
  {
    rollNo: { type: String, required: true, unique: true, trim: true, uppercase: true, maxlength: 20 },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address'],
    },
    branch: { type: String, required: true, enum: BRANCHES },
    semester: { type: Number, required: true, min: 1, max: 8 },
    cgpa: { type: Number, min: 0, max: 10, default: null },
  },
  { timestamps: true }
);

export const Student = mongoose.model('Student', studentSchema);
