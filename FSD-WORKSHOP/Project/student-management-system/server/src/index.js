import mongoose from 'mongoose';
import { createApp } from './app.js';
import { loadConfig } from './config.js';

try {
  const config = loadConfig();
  await mongoose.connect(config.mongoUri);
  console.log('MongoDB connected');
  createApp(config).listen(config.port, (err) => {
    if (err) {
      console.error(`Could not start on port ${config.port}: ${err.message}`);
      process.exit(1);
    }
    console.log(`Server running at http://localhost:${config.port}`);
  });
} catch (err) {
  console.error('Could not start:', err.message);
  process.exit(1);
}
