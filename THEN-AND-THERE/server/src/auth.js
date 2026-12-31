import jwt from 'jsonwebtoken';
import { Capsule, Opening, User } from './models.js';

const text = (value) => (typeof value === 'string' ? value : '');

// There is no login. Each browser gets its own guest and keeps the token,
// so losing the token (clearing site data) means losing that guest.
export function createAuth({ jwtSecret }) {
  async function createGuest(req, res) {
    const user = await User.create({});
    const token = jwt.sign({ sub: user.id }, jwtSecret, { expiresIn: '365d' });
    res.status(201).json({ token, user: { id: user.id, name: user.name } });
  }

  async function rename(req, res) {
    req.user.name = text(req.body?.name);
    await req.user.save();
    res.json({ id: req.user.id, name: req.user.name });
  }

  // Removes the guest, everything they dropped, and their record of opened capsules
  async function deleteGuest(req, res) {
    const { user } = req;
    const dropped = await Capsule.find({ creator: user._id }).distinct('_id');
    await Opening.deleteMany({ $or: [{ user: user._id }, { capsule: { $in: dropped } }] });
    await Capsule.deleteMany({ creator: user._id });
    await Capsule.updateMany({ recipients: user._id }, { $pull: { recipients: user._id } });
    await user.deleteOne();
    // No details, because some of these capsules were private; open maps just reload
    if (dropped.length > 0) req.app.get('io').to('everyone').emit('capsule:removed', {});
    res.json({ message: 'Your data has been deleted' });
  }

  // Returns the user, or null for a missing, invalid or expired token
  async function userFromToken(token) {
    let payload;
    try {
      payload = jwt.verify(text(token), jwtSecret, { algorithms: ['HS256'] });
    } catch {
      return null;
    }
    return User.findById(payload.sub);
  }

  async function requireAuth(req, res, next) {
    const [scheme, token] = (req.headers.authorization ?? '').split(' ');
    req.user = scheme === 'Bearer' ? await userFromToken(token) : null;
    if (!req.user) return res.status(401).json({ message: 'This guest no longer exists' });
    next();
  }

  return { createGuest, rename, deleteGuest, requireAuth, userFromToken };
}
