import mongoose from 'mongoose';
import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { prepareDatabase } from './models.js';

try {
  const config = loadConfig();
  await mongoose.connect(config.mongoUri);
  console.log('MongoDB connected');
  await prepareDatabase();

  const server = createApp(config);
  server.on('error', (err) => {
    console.error(`Could not start on port ${config.port}: ${err.message}`);
    process.exit(1);
  });
  // Hosts send SIGTERM before replacing the app
  process.once('SIGTERM', async () => {
    await server.shutDown();
    await mongoose.disconnect();
  });
  server.listen(config.port, () => console.log(`Server running at http://localhost:${config.port}`));
} catch (err) {
  console.error('Could not start:', err.message);
  process.exit(1);
}
