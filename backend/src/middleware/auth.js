'use strict';

/**
 * JWT cookie verification middleware.
 * Reads the 'token' cookie, verifies it, and attaches req.user = { id, name, phone }.
 */

const jwt = require('jsonwebtoken');

function requireAuth(req, res, next) {
  const token = req.cookies && req.cookies.token;

  if (!token) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.id, name: payload.name, phone: payload.phone };
    return next();
  } catch (_err) {
    return res.status(401).json({ error: 'Session expired, please log in again' });
  }
}

module.exports = requireAuth;
