// Adds a few capsules around India Gate, for demos.
// Running it again resets only what the two demo people dropped.
import mongoose from 'mongoose';
import { loadConfig } from './config.js';
import { Capsule, Opening, prepareDatabase, User } from './models.js';

const PEOPLE = [
  { _id: new mongoose.Types.ObjectId('00000000000000000000de01'), name: 'Asha' },
  { _id: new mongoose.Types.ObjectId('00000000000000000000de02'), name: 'Ravi' },
];
const DAY = 86_400_000;
const inDays = (days) => new Date(Date.now() + days * DAY);

await mongoose.connect(loadConfig().mongoUri);
await prepareDatabase();
const [asha, ravi] = await Promise.all(
  PEOPLE.map(({ _id, name }) => User.findOneAndUpdate({ _id }, { name }, { upsert: true, returnDocument: 'after' }))
);

const old = await Capsule.find({ creator: { $in: [asha._id, ravi._id] } }).distinct('_id');
await Opening.deleteMany({ capsule: { $in: old } });
await Capsule.deleteMany({ _id: { $in: old } });

const drop = (creator, title, placeName, [lat, lng], unlockAt, message, isPrivate = false) => ({
  creator: creator._id, title, placeName, unlockAt, message, isPrivate,
  location: { type: 'Point', coordinates: [lng, lat] },
});
const capsules = await Capsule.create([
  drop(asha, 'Where we met', 'India Gate lawns', [28.6131, 77.2297], inDays(-2), 'You asked me for directions and then walked the wrong way anyway. Best wrong turn ever.'),
  drop(asha, 'Graduation day', 'Children’s Park', [28.6112, 77.2318], inDays(540), 'If you are reading this, we made it through every last viva.'),
  drop(asha, 'A secret by the memorial', 'War Memorial', [28.6129, 77.2331], inDays(-1), 'Your birthday gift is with the tea seller at gate 2. Say my name.', true),
  drop(ravi, 'Best jalebi in Delhi', 'Chandni Chowk', [28.6562, 77.2303], inDays(-10), 'Third shop on the left. Go before eleven, and ask for them hot.'),
]);
console.log(`Added ${capsules.length} capsules. The private one opens from this path: /c/${capsules.find((c) => c.isPrivate).id}`);
await mongoose.disconnect();
