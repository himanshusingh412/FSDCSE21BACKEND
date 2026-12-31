// Adds two demo accounts and a few capsules around India Gate, for local demos.
// Running it again resets only what these two accounts dropped.
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { loadConfig } from './config.js';
import { Capsule, Opening, User } from './models.js';

const PASSWORD = 'demo-pass-123';
const PEOPLE = [
  { name: 'Asha', email: 'asha@demo.example' },
  { name: 'Ravi', email: 'ravi@demo.example' },
];
const DAY = 86_400_000;
const inDays = (days) => new Date(Date.now() + days * DAY);

if (process.env.NODE_ENV === 'production') {
  console.error('The demo accounts have a public password, so they are not added in production.');
  process.exit(1);
}

await mongoose.connect(loadConfig().mongoUri);
const passwordHash = await bcrypt.hash(PASSWORD, 10);
const [asha, ravi] = await Promise.all(
  PEOPLE.map((person) =>
    User.findOneAndUpdate({ email: person.email }, { ...person, passwordHash }, { upsert: true, returnDocument: 'after' })
  )
);

const old = await Capsule.find({ creator: { $in: [asha._id, ravi._id] } }).distinct('_id');
await Opening.deleteMany({ capsule: { $in: old } });
await Capsule.deleteMany({ _id: { $in: old } });

const drop = (creator, title, placeName, [lat, lng], unlockAt, message, recipientEmail = null) => ({
  creator: creator._id, title, placeName, unlockAt, message, recipientEmail,
  location: { type: 'Point', coordinates: [lng, lat] },
});
await Capsule.create([
  drop(asha, 'Where we met', 'India Gate lawns', [28.6131, 77.2297], inDays(-2), 'You asked me for directions and then walked the wrong way anyway. Best wrong turn ever.'),
  drop(asha, 'Graduation day', 'Children’s Park', [28.6112, 77.2318], inDays(540), 'If you are reading this, we made it through every last viva.'),
  drop(asha, 'Only for Ravi', 'War Memorial', [28.6129, 77.2331], inDays(-1), 'Your birthday gift is with the tea seller at gate 2. Say my name.', ravi.email),
  drop(ravi, 'Best jalebi in Delhi', 'Chandni Chowk', [28.6562, 77.2303], inDays(-10), 'Third shop on the left. Go before eleven, and ask for them hot.'),
]);
console.log(`Added 4 capsules. Log in as ${PEOPLE.map((p) => p.email).join(' or ')}; the password is in src/seed.js.`);
await mongoose.disconnect();
