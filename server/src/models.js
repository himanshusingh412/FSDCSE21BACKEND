import mongoose from 'mongoose';

const { Schema } = mongoose;
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const email = {
  type: String,
  trim: true,
  lowercase: true,
  maxlength: [254, 'Email is too long'],
  match: [EMAIL_PATTERN, 'Enter a valid email address'],
};

const userSchema = new Schema({
  name: { type: String, trim: true, required: [true, 'Enter your name'], maxlength: [60, 'Name is too long'] },
  email: { ...email, required: [true, 'Enter your email'], unique: true },
  passwordHash: { type: String, required: true },
});

const capsuleSchema = new Schema(
  {
    title: { type: String, trim: true, required: [true, 'Give the capsule a title'], maxlength: [80, 'Title is too long'] },
    message: { type: String, trim: true, required: [true, 'Write a message'], maxlength: [2000, 'Message is too long'] },
    placeName: { type: String, trim: true, default: '', maxlength: [40, 'Place name is too long'] },
    // GeoJSON order is [longitude, latitude]
    location: {
      type: { type: String, enum: ['Point'], required: true },
      coordinates: { type: [Number], required: true },
    },
    unlockAt: { type: Date, required: [true, 'Choose when it opens'] },
    // null means anyone can open it
    recipientEmail: { ...email, default: null },
    creator: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  },
  { timestamps: true }
);
capsuleSchema.index({ location: '2dsphere' });
capsuleSchema.index({ recipientEmail: 1 });

// One record for each person who has opened a capsule
const openingSchema = new Schema({
  capsule: { type: Schema.Types.ObjectId, ref: 'Capsule', required: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  openedAt: { type: Date, required: true },
});
openingSchema.index({ capsule: 1, user: 1 }, { unique: true });

export const User = mongoose.model('User', userSchema);
export const Capsule = mongoose.model('Capsule', capsuleSchema);
export const Opening = mongoose.model('Opening', openingSchema);
