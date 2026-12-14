const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email };
}

function readCredentials(body) {
  const { email, password } = body || {};
  if (typeof email !== 'string' || typeof password !== 'string') return null;
  const normalized = email.trim().toLowerCase();
  if (normalized.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) return null;
  // bcrypt can only use the first 72 bytes of a password.
  if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) return null;
  return { email: normalized, password };
}

function createAuthController(jwtSecret, users = User) {
  async function register(req, res) {
    try {
      const credentials = readCredentials(req.body);
      const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      if (!name || name.length > 100 || !credentials) {
        return res.status(400).json({ message: 'Enter a name, valid email, and a password of at least 8 characters and at most 72 bytes.' });
      }
      const passwordHash = await bcrypt.hash(credentials.password, 12);
      const user = await users.create({ name, email: credentials.email, passwordHash });
      return res.status(201).json({ user: publicUser(user) });
    } catch (error) {
      if (error.code === 11000) return res.status(400).json({ message: 'This email is already registered.' });
      return res.status(500).json({ message: 'Could not register. Please try again.' });
    }
  }

  async function login(req, res) {
    try {
      const credentials = readCredentials(req.body);
      if (!credentials) return res.status(400).json({ message: 'Enter a valid email and password.' });
      const user = await users.findOne({ email: credentials.email }).select('+passwordHash');
      if (!user || !(await bcrypt.compare(credentials.password, user.passwordHash))) {
        return res.status(401).json({ message: 'Invalid email or password.' });
      }
      const token = jwt.sign({}, jwtSecret, { algorithm: 'HS256', subject: user.id, expiresIn: '1h' });
      return res.status(200).json({ token, user: publicUser(user) });
    } catch {
      return res.status(500).json({ message: 'Could not log in. Please try again.' });
    }
  }

  return { register, login };
}

module.exports = { createAuthController };
