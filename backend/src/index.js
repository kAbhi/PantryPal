'use strict';

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const authRoutes = require('./routes/auth');
const pantryRoutes = require('./routes/pantry');

const app = express();
const PORT = process.env.PORT || 3001;

// CORS — kept for direct API access (curl, testing, non-browser clients).
// In production the browser never calls Render directly — all /api/* requests
// are proxied through Next.js rewrites on the Vercel domain, so this header is
// not exercised by normal frontend traffic. FRONTEND_URL is still set so that
// direct calls during development or testing are accepted.
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    exposedHeaders: ['Set-Cookie'],
  })
);

// Body parsing & cookies
app.use(express.json());
app.use(cookieParser());

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/pantry', pantryRoutes);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Global error handler
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`PantryPal backend listening on http://localhost:${PORT}`);
});

module.exports = app;
