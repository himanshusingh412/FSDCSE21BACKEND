import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from './models.js';

const HASH_ROUNDS = 10;
// Compared when the email is unknown, so both failures take the same time
const UNKNOWN_USER_HASH = bcrypt.hashSync('no such user', HASH_ROUNDS);

const text = (value) => (typeof value === 'string' ? value : '');

export function createAuth({ jwtSecret }) {
  const session = (user) => ({
    token: jwt.sign({ sub: user.id }, jwtSecret, { expiresIn: '7d' }),
    user: { id: user.id, name: user.name, email: user.email },
  });

  async function register(req, res) {
    const { name, email, password } = req.body ?? {};
    // bcrypt ignores everything after 72 bytes
    if (text(password).length < 8 || Buffer.byteLength(text(password)) > 72) {
      return res.status(400).json({ message: 'Use a password of 8 to 72 characters' });
    }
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

  return { register, login, requireAuth, userFromToken };
}
