import { createServer } from 'node:http';
import path from 'node:path';
import compression from 'compression';
import express from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { createAuth } from './auth.js';
import { capsuleRoutes } from './capsules.js';
import { createRealtime } from './realtime.js';

const CLIENT_DIR = path.join(import.meta.dirname, '../../client/dist');

// The page may load only its own files, plus OpenStreetMap tiles
const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      imgSrc: ["'self'", 'data:', 'https://tile.openstreetmap.org'],
      // Lets the app also work on http://localhost
      upgradeInsecureRequests: null,
    },
  },
  // OpenStreetMap asks apps to identify themselves with a referrer
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
});

// Returns an HTTP server that handles the API, live updates and the built client
export function createApp(config) {
  const app = express();
  const auth = createAuth(config);
  const io = createRealtime(auth);

  app.set('io', io);
  if (config.trustProxy) app.set('trust proxy', 1);
  app.use(securityHeaders);
  app.use(compression());
  app.use(express.json());

  app.get('/api/health', (req, res) => {
    const connected = mongoose.connection.readyState === 1;
    res.status(connected ? 200 : 503).json({ database: connected ? 'connected' : 'disconnected' });
  });

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    skipSuccessfulRequests: true,
    // Some hosts, such as Railway, put the visitor's address in their own header
    keyGenerator: (req) => ipKeyGenerator((config.clientIpHeader && req.get(config.clientIpHeader)) || req.ip),
    message: { message: 'Too many attempts. Try again in 15 minutes.' },
  });
  app.post('/api/register', authLimiter, auth.register);
  app.post('/api/login', authLimiter, auth.login);
  app.put('/api/account/password', authLimiter, auth.requireAuth, auth.changePassword);
  app.delete('/api/account', authLimiter, auth.requireAuth, auth.deleteAccount);
  app.use('/api', auth.requireAuth, capsuleRoutes(io));
  app.use('/api', (req, res) => res.status(404).json({ message: 'Route not found' }));

  // Express also serves the built React app, including its page addresses
  // Vite puts a hash in each asset name, so browsers can keep those files for a year
  app.use('/assets', express.static(path.join(CLIENT_DIR, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false }));
  app.use(express.static(CLIENT_DIR));
  app.get(['/vault', '/new', '/account', '/c/:id', '/c/:id/edit'], (req, res) => res.sendFile('index.html', { root: CLIENT_DIR }));

  // Any other address goes to the map instead of a bare error page
  app.get('/{*path}', (req, res) => res.redirect('/'));

  app.use((err, req, res, next) => {
    if (err.name === 'ValidationError') {
      const message = Object.values(err.errors)
        .map((e) => (e.name === 'CastError' ? `${e.path} is not valid` : e.message))
        .join('. ');
      return res.status(400).json({ message });
    }
    if (err.code === 11000) return res.status(409).json({ message: 'An account with this email already exists' });
    if (err.status === 404) return res.status(404).json({ message: 'File not found' });
    if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON body' });
    if (err.type === 'entity.too.large') return res.status(413).json({ message: 'That is too long to send' });
    console.error(err);
    res.status(500).json({ message: 'Something went wrong' });
  });

  const server = createServer(app);
  io.attach(server);
  // Closing Socket.IO also closes the HTTP server and every open map
  server.shutDown = () => io.close();
  return server;
}
