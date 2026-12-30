import { createHash, timingSafeEqual } from 'node:crypto';
import jwt from 'jsonwebtoken';

// Hash both sides so the compared buffers always have the same length
function safeEqual(a, b) {
  const digest = (value) => createHash('sha256').update(String(value)).digest();
  return timingSafeEqual(digest(a), digest(b));
}

export function createAuth(config) {
  function login(req, res) {
    const { username, password } = req.body ?? {};
    const validUser = safeEqual(username, config.adminUsername);
    const validPassword = safeEqual(password, config.adminPassword);
    if (!validUser || !validPassword) {
      return res.status(401).json({ message: 'Wrong username or password' });
    }
    const token = jwt.sign({ sub: config.adminUsername }, config.jwtSecret, { expiresIn: '8h' });
    res.json({ token });
  }

  function requireAuth(req, res, next) {
    const [scheme, token] = (req.headers.authorization ?? '').split(' ');
    try {
      if (scheme !== 'Bearer') throw new Error('No token');
      jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
      next();
    } catch {
      res.status(401).json({ message: 'Please log in again' });
    }
  }

  return { login, requireAuth };
}
