import mongoose from 'mongoose';
import { createApp } from './app.js';
import { loadConfig } from './config.js';

try {
  const config = loadConfig();
  await mongoose.connect(config.mongoUri);
  console.log('MongoDB connected');
  // The geo queries fail without the 2dsphere index, so wait for indexes
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));

  const server = createApp(config);
  server.on('error', (err) => {
    console.error(`Could not start on port ${config.port}: ${err.message}`);
    process.exit(1);
  });
  // Hosts send SIGTERM before replacing the app; close cleanly so MongoDB is not left with open connections
  process.once('SIGTERM', () => {
    server.closeAllConnections();
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0); // open sockets would keep Node running
    });
  });
  server.listen(config.port, () => console.log(`Server running at http://localhost:${config.port}`));
} catch (err) {
  console.error('Could not start:', err.message);
  process.exit(1);
}
