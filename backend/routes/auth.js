/**
 * POST /api/auth/login — Returns JWT token
 * Simple credential check (extend with a User model for production)
 */

const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

// Demo admin user — in production, store hashed passwords in MongoDB
const DEMO_USER = {
  username: 'admin',
  // bcrypt hash of 'netsentinel123' — change in production
  passwordHash: '$2a$10$CwTycUXWue0Thq9StjUM0uKIiqQ.oXUZFW.1E1nKEXrV.d1UGIY5.',
};

router.post('/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' });
  }

  if (username !== DEMO_USER.username) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const valid = await bcrypt.compare(password, DEMO_USER.passwordHash);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = jwt.sign(
    { username, role: 'admin' },
    process.env.JWT_SECRET || 'dev-secret',
    { expiresIn: '24h' }
  );

  res.json({ token, username, role: 'admin' });
});

// Middleware to protect routes (attach to any route that needs auth)
const requireAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }
  try {
    const decoded = jwt.verify(authHeader.slice(7), process.env.JWT_SECRET || 'dev-secret');
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
};

module.exports = router;
module.exports.requireAuth = requireAuth;
