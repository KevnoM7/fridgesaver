const express = require('express');
const { createAuthController } = require('../controllers/auth');

function authRoutes(jwtSecret, users) {
  const router = express.Router();
  const { register, login } = createAuthController(jwtSecret, users);
  router.post('/register', register);
  router.post('/login', login);
  return router;
}

module.exports = authRoutes;
