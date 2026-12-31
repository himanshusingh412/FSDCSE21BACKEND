import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';

const { Schema } = mongoose;

const userSchema = new Schema({
  name: { type: String, trim: true, default: 'Guest', required: [true, 'Enter a name'], maxlength: [60, 'Name is too long'] },
});

const capsuleSchema = new Schema(
  {
    // Private capsules are protected by their link, and normal ObjectIds can be guessed
    _id: { type: Schema.Types.ObjectId, default: () => new mongoose.Types.ObjectId(randomBytes(12)) },
    title: { type: String, trim: true, required: [true, 'Give the capsule a title'], maxlength: [80, 'Title is too long'] },
    message: { type: String, trim: true, required: [true, 'Write a message'], maxlength: [2000, 'Message is too long'] },
    placeName: { type: String, trim: true, default: '', maxlength: [40, 'Place name is too long'] },
    // GeoJSON order is [longitude, latitude]
    location: {
      type: { type: String, enum: ['Point'], required: true },
      coordinates: { type: [Number], required: true },
    },
    unlockAt: { type: Date, required: [true, 'Choose when it opens'] },
    // A private capsule is missing from the public map. Opening its link adds you to `recipients`.
    isPrivate: { type: Boolean, default: false },
    recipients: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    creator: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  },
  { timestamps: true }
);
capsuleSchema.index({ location: '2dsphere' });
capsuleSchema.index({ recipients: 1 });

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

// Updates the indexes and any capsules saved when the app still had accounts
export async function prepareDatabase() {
  await Capsule.collection.updateMany({ isPrivate: { $exists: false } }, [
    { $set: { isPrivate: { $eq: [{ $type: '$recipientEmail' }, 'string'] } } },
  ]);
  // Also drops old indexes; the unique one on email would reject every second guest
  await Promise.all([User, Capsule, Opening].map((model) => model.syncIndexes()));
}
