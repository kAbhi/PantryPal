'use strict';

const { Router } = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const { findByPhone, findById, createUser, updateUser } = require('../services/users');
const requireAuth = require('../middleware/auth');

const router = Router();

const COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000; // 7 days in ms
const isProduction = process.env.NODE_ENV === 'production';

function signToken(user) {
  return jwt.sign(
    { id: user.id, name: user.name, phone: user.phone, onboardingComplete: user.onboardingComplete },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

// HttpOnly cookie read by the backend requireAuth middleware.
// SameSite=Lax is safe because the frontend proxies all /api/* requests through
// Next.js rewrites — the browser sees everything as same-origin (vercel.app).
function setAuthCookie(res, token) {
  res.cookie('token', token, {
    httpOnly: true,
    maxAge: COOKIE_MAX_AGE,
    secure: isProduction,
    sameSite: 'lax',
  });
}

// Readable (non-httpOnly) cookie verified by the Next.js Edge proxy on Vercel.
// Because API requests are proxied through Next.js, this cookie is stored on
// vercel.app — making it visible to the Edge proxy for route-guard decisions.
function setSessionCookie(res, token) {
  res.cookie('session', token, {
    httpOnly: false,
    maxAge: COOKIE_MAX_AGE,
    secure: isProduction,
    sameSite: 'lax',
  });
}

// POST /api/auth/register
router.post('/register', async (req, res, next) => {
  try {
    const { name, phone, password } = req.body;

    if (!name || !phone || !password) {
      return res.status(400).json({ error: 'name, phone, and password are required' });
    }
    if (!/^\d{10}$/.test(phone)) {
      return res.status(400).json({ error: 'phone must be a 10-digit number' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'password must be at least 6 characters' });
    }

    const existing = await findByPhone(phone);
    if (existing) {
      return res.status(400).json({ error: 'An account with this phone number already exists' });
    }

    const user = await createUser({ name, phone, password });
    const token = signToken(user);
    setAuthCookie(res, token);
    setSessionCookie(res, token);

    return res.status(201).json({
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        onboardingComplete: user.onboardingComplete,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { phone, password } = req.body;

    if (!phone || !password) {
      return res.status(400).json({ error: 'phone and password are required' });
    }

    const user = await findByPhone(phone);
    if (!user) {
      return res.status(401).json({ error: 'No account found with this phone number' });
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      return res.status(401).json({ error: 'Incorrect password' });
    }

    const token = signToken(user);
    setAuthCookie(res, token);
    setSessionCookie(res, token);

    return res.status(200).json({
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        onboardingComplete: user.onboardingComplete,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/logout
router.post('/logout', (_req, res) => {
  res.clearCookie('token',   { httpOnly: true,  secure: isProduction, sameSite: 'lax' });
  res.clearCookie('session', { httpOnly: false, secure: isProduction, sameSite: 'lax' });
  return res.status(200).json({ message: 'Logged out successfully' });
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    return res.status(200).json({
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        onboardingComplete: user.onboardingComplete,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/complete-onboarding
router.post('/complete-onboarding', requireAuth, async (req, res, next) => {
  try {
    const updatedUser = await updateUser(req.user.id, { onboardingComplete: true });
    // Re-sign and re-set both cookies so the Edge middleware session cookie
    // immediately reflects onboardingComplete: true without requiring a new login.
    const token = signToken(updatedUser);
    setAuthCookie(res, token);
    setSessionCookie(res, token);
    return res.status(200).json({ message: 'Onboarding complete' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
