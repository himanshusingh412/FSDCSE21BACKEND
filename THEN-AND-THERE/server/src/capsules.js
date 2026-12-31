import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import mongoose from 'mongoose';
import { Capsule, Opening } from './models.js';

export const UNLOCK_RADIUS_M = 50;
const MAX_RESULTS = 200;

// Public capsules, private ones whose link this user has opened, and their own
const visibleTo = (user) => ({
  $or: [{ isPrivate: false }, { recipients: user._id }, { creator: user._id }],
});

// Returns [longitude, latitude], or null if the values are not a real position
function readPoint({ lat, lng } = {}) {
  const [y, x] = [lat, lng].map((v) => (v === '' || v == null || typeof v === 'object' ? NaN : Number(v)));
  return Math.abs(y) <= 90 && Math.abs(x) <= 180 ? [x, y] : null;
}

// Finds capsules this user may see, or any capsule when `hasLink` is set. With `near`, adds distances and sorts by them.
async function findCapsules(user, { match = {}, near, hasLink = false } = {}) {
  const query = hasLink ? match : { $and: [visibleTo(user), match] };
  const firstStage = near
    ? [{
        $geoNear: {
          near: { type: 'Point', coordinates: near },
          key: 'location',
          distanceField: 'distance',
          spherical: true,
          query,
        },
      }]
    : [{ $match: query }, { $sort: { createdAt: -1 } }];

  const capsules = await Capsule.aggregate([
    ...firstStage,
    { $limit: MAX_RESULTS },
    { $lookup: { from: 'users', localField: 'creator', foreignField: '_id', as: 'creatorUser' } },
    { $lookup: { from: 'openings', localField: '_id', foreignField: 'capsule', as: 'openings' } },
  ]);
  return capsules.map((capsule) => present(capsule, user));
}

// What the browser receives. A sealed capsule never includes its message.
function present(capsule, user) {
  const isMine = capsule.creator.equals(user._id);
  const opening = capsule.openings.find((o) => o.user.equals(user._id));
  const [lng, lat] = capsule.location.coordinates;
  return {
    id: capsule._id,
    title: capsule.title,
    placeName: capsule.placeName,
    lat,
    lng,
    createdAt: capsule.createdAt,
    unlockAt: capsule.unlockAt,
    isPrivate: capsule.isPrivate,
    isMine,
    creatorName: capsule.creatorUser[0]?.name ?? 'Someone',
    distance: capsule.distance ?? null,
    openedAt: opening?.openedAt ?? null,
    ...(isMine && { openCount: capsule.openings.length }),
    ...((isMine || opening) && { message: capsule.message }),
  };
}

// `io` is the Socket.IO server; see realtime.js for the rooms
export function capsuleRoutes(io) {
  const router = Router();

  const audience = (capsule) =>
    capsule.isPrivate
      ? io.to([capsule.creator, ...capsule.recipients].map((id) => `user:${id}`))
      : io.to('everyone');

  router.param('id', (req, res, next, id) => {
    if (!/^[a-f\d]{24}$/i.test(id)) return res.status(404).json({ message: 'Capsule not found' });
    req.capsuleId = new mongoose.Types.ObjectId(id);
    next();
  });

  router.get('/capsules', async (req, res) => {
    res.json(await findCapsules(req.user, { near: readPoint(req.query) }));
  });

  router.get('/vault', async (req, res) => {
    const { user } = req;
    const openings = await Opening.find({ user: user._id });
    const openedIds = openings.map((o) => o.capsule);
    const [dropped, received, opened] = await Promise.all([
      findCapsules(user, { match: { creator: user._id } }),
      findCapsules(user, { match: { recipients: user._id, creator: { $ne: user._id }, _id: { $nin: openedIds } } }),
      findCapsules(user, { match: { _id: { $in: openedIds } } }),
    ]);
    opened.sort((a, b) => b.openedAt - a.openedAt);
    res.json({ dropped, received, opened });
  });

  router.get('/capsules/:id', async (req, res) => {
    // Knowing the id means having the link. Remember it, so a private capsule joins this person's map and vault.
    await Capsule.updateOne(
      { _id: req.capsuleId, isPrivate: true, creator: { $ne: req.user._id } },
      { $addToSet: { recipients: req.user._id } }
    );
    const [capsule] = await findCapsules(req.user, { match: { _id: req.capsuleId }, near: readPoint(req.query), hasLink: true });
    if (!capsule) return res.status(404).json({ message: 'Capsule not found' });
    res.json(capsule);
  });

  router.post('/capsules', async (req, res) => {
    const { title, message, placeName, unlockAt, isPrivate } = req.body ?? {};
    const coordinates = readPoint(req.body);
    if (!coordinates) return res.status(400).json({ message: 'Choose a spot on the map' });

    const capsule = await Capsule.create({
      title,
      message,
      placeName,
      unlockAt,
      isPrivate: isPrivate === true,
      location: { type: 'Point', coordinates },
      creator: req.user._id,
    });
    audience(capsule).emit('capsule:new', {
      id: capsule.id,
      title: capsule.title,
      creatorId: req.user.id,
      creatorName: req.user.name,
    });
    const [created] = await findCapsules(req.user, { match: { _id: capsule._id } });
    res.status(201).json(created);
  });

  // Editing stops once someone has opened it, so nobody reads a changed message
  router.put('/capsules/:id', async (req, res) => {
    const capsule = await Capsule.findOne({ _id: req.capsuleId, creator: req.user._id });
    if (!capsule) return res.status(404).json({ message: 'Capsule not found' });
    if (await Opening.exists({ capsule: capsule._id })) {
      return res.status(409).json({ message: 'Someone has opened this capsule, so it can no longer be changed' });
    }
    const { title, message, placeName, unlockAt } = req.body ?? {};
    capsule.set({ title, message, placeName, unlockAt });
    await capsule.save();
    audience(capsule).emit('capsule:changed', { id: capsule.id });
    const [changed] = await findCapsules(req.user, { match: { _id: capsule._id } });
    res.json(changed);
  });

  const openLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    keyGenerator: (req) => req.user.id,
    message: { message: 'Too many tries. Wait a minute, then try again.' },
  });

  router.post('/capsules/:id/open', openLimiter, async (req, res) => {
    const { user, capsuleId } = req;
    const near = readPoint(req.body);
    if (!near) return res.status(400).json({ message: 'Your location is needed to open this capsule' });

    const [capsule] = await findCapsules(user, { match: { _id: capsuleId }, near, hasLink: true });
    if (!capsule) return res.status(404).json({ message: 'Capsule not found' });
    if (capsule.message) return res.json(capsule); // their own, or opened before

    // Both locks are checked here, with the server's clock and MongoDB's distance
    const tooEarly = capsule.unlockAt > new Date();
    const tooFar = capsule.distance > UNLOCK_RADIUS_M;
    if (tooEarly || tooFar) {
      const message = tooEarly
        ? 'This capsule is still sealed. Come back when its date arrives.'
        : `Get within ${UNLOCK_RADIUS_M} m to open this. You are ${Math.round(capsule.distance)} m away.`;
      return res.status(403).json({ message, tooEarly, tooFar });
    }

    await Opening.updateOne(
      { capsule: capsuleId, user: user._id },
      { $setOnInsert: { openedAt: new Date() } },
      { upsert: true }
    );
    const { creator, title } = await Capsule.findById(capsuleId);
    io.to(`user:${creator}`).emit('capsule:opened', { id: capsuleId, title, openedBy: user.name });
    const [opened] = await findCapsules(user, { match: { _id: capsuleId }, near, hasLink: true });
    res.json(opened);
  });

  // Only the creator can see who has opened a capsule
  router.get('/capsules/:id/openings', async (req, res) => {
    const capsule = await Capsule.exists({ _id: req.capsuleId, creator: req.user._id });
    if (!capsule) return res.status(404).json({ message: 'Capsule not found' });
    const openings = await Opening.find({ capsule: capsule._id }).sort({ openedAt: -1 }).limit(MAX_RESULTS).populate('user', 'name');
    res.json(openings.map((o) => ({ id: o.id, name: o.user?.name ?? 'Someone', openedAt: o.openedAt })));
  });

  router.delete('/capsules/:id', async (req, res) => {
    const capsule = await Capsule.findOneAndDelete({ _id: req.capsuleId, creator: req.user._id });
    if (!capsule) return res.status(404).json({ message: 'Capsule not found' });
    await Opening.deleteMany({ capsule: capsule._id });
    audience(capsule).emit('capsule:removed', { id: capsule.id });
    res.json({ message: 'Capsule deleted' });
  });

  return router;
}
