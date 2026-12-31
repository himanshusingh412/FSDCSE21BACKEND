import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Capsule, Opening, User } from './models.js';

const HASH_ROUNDS = 10;
// Compared when the email is unknown, so both failures take the same time
const UNKNOWN_USER_HASH = bcrypt.hashSync('no such user', HASH_ROUNDS);

const text = (value) => (typeof value === 'string' ? value : '');

// bcrypt ignores everything after 72 bytes
const isGoodPassword = (value) => text(value).length >= 8 && Buffer.byteLength(value) <= 72;
const PASSWORD_RULE = 'Use a password of 8 to 72 characters';

export function createAuth({ jwtSecret }) {
  const session = (user) => ({
    token: jwt.sign({ sub: user.id }, jwtSecret, { expiresIn: '7d' }),
    user: { id: user.id, name: user.name, email: user.email },
  });

  async function register(req, res) {
    const { name, email, password } = req.body ?? {};
    if (!isGoodPassword(password)) return res.status(400).json({ message: PASSWORD_RULE });
    const passwordHash = await bcrypt.hash(password, HASH_ROUNDS);
    const user = await User.create({ name: text(name), email: text(email), passwordHash });
    res.status(201).json(session(user));
  }

  async function login(req, res) {
    const { email, password } = req.body ?? {};
    const user = await User.findOne({ email: text(email).trim().toLowerCase() });
    const matches = await bcrypt.compare(text(password), user?.passwordHash ?? UNKNOWN_USER_HASH);
    if (!user || !matches) return res.status(401).json({ message: 'Wrong email or password' });
    res.json(session(user));
  }

  async function changePassword(req, res) {
    const { currentPassword, newPassword } = req.body ?? {};
    if (!(await bcrypt.compare(text(currentPassword), req.user.passwordHash))) {
      return res.status(403).json({ message: 'Your current password is wrong' });
    }
    if (!isGoodPassword(newPassword)) return res.status(400).json({ message: PASSWORD_RULE });
    req.user.passwordHash = await bcrypt.hash(newPassword, HASH_ROUNDS);
    await req.user.save();
    res.json({ message: 'Password changed' });
  }

  // Removes the person, everything they dropped, and their record of opened capsules
  async function deleteAccount(req, res) {
    const { user } = req;
    if (!(await bcrypt.compare(text(req.body?.password), user.passwordHash))) {
      return res.status(403).json({ message: 'That password is wrong' });
    }
    const dropped = await Capsule.find({ creator: user._id }).distinct('_id');
    await Opening.deleteMany({ $or: [{ user: user._id }, { capsule: { $in: dropped } }] });
    await Capsule.deleteMany({ creator: user._id });
    await user.deleteOne();
    // No details, because some of these capsules were private; open maps just reload
    if (dropped.length > 0) req.app.get('io').to('everyone').emit('capsule:removed', {});
    res.json({ message: 'Account deleted' });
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
    if (!req.user) return res.status(401).json({ message: 'Please log in again' });
    next();
  }

  return { register, login, changePassword, deleteAccount, requireAuth, userFromToken };
}
