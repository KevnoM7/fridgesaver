const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const User = require('./models/User');
const authRoutes = require('./routes/auth');
const itemRoutes = require('./routes/items');
const recipeRoutes = require('./routes/recipe');

function createApp(frontendUrl, { jwtSecret, users, items, makeRecipe } = {}) {
  const app = express();
  app.use(cors({ origin: (origin, callback) => callback(null, origin === frontendUrl) }));
  app.use(express.json());

  app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  if (jwtSecret) app.use('/api', authRoutes(jwtSecret, users));
  if (jwtSecret) app.use('/api', itemRoutes(jwtSecret, items));
  if (jwtSecret) app.use('/api', recipeRoutes(jwtSecret, items, makeRecipe));

  app.use((error, _req, res, _next) => {
    if (error.type === 'entity.parse.failed' || error.type === 'entity.too.large') {
      return res.status(400).json({ message: 'Send a valid JSON request within the size limit.' });
    }
    return res.status(500).json({ message: 'Something went wrong. Please try again.' });
  });

  return app;
}

async function start() {
  try {
    require('dotenv').config({ quiet: true });
    const { MONGODB_URI, FRONTEND_URL, JWT_SECRET, PORT = '5000' } = process.env;
    if (!MONGODB_URI || !FRONTEND_URL) {
      console.error('Set MONGODB_URI and FRONTEND_URL in server/.env before starting.');
      process.exitCode = 1;
      return;
    }
    if (!JWT_SECRET || Buffer.byteLength(JWT_SECRET, 'utf8') < 32) {
      console.error('Set JWT_SECRET to a random value of at least 32 bytes in server/.env.');
      process.exitCode = 1;
      return;
    }
    if (!/^\d+$/.test(PORT) || Number(PORT) < 1 || Number(PORT) > 65535) {
      console.error('PORT must be a number between 1 and 65535.');
      process.exitCode = 1;
      return;
    }

    // Accept requests only after the initial database connection succeeds.
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    // Ensure the unique email index is ready before accepting registrations.
    await User.init();
    const server = createApp(FRONTEND_URL, { jwtSecret: JWT_SECRET }).listen(Number(PORT), '0.0.0.0');
    server.once('listening', () => process.stdout.write(`FridgeSaver API listening on port ${PORT}\n`));
    server.once('error', async (error) => {
      console.error(`Could not start HTTP server: ${error.code || error.name}`);
      process.exitCode = 1;
      await mongoose.disconnect().catch(() => {});
    });
  } catch (error) {
    // Avoid printing connection details that may contain credentials.
    console.error(`Startup failed (${error.name}). Check the Atlas URI, credentials, and network access.`);
    process.exitCode = 1;
    await mongoose.disconnect().catch(() => {});
  }
}

if (require.main === module) start();
module.exports = { createApp };
