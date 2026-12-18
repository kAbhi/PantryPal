'use strict';

const { Router } = require('express');

const router = Router();

// Routes will be implemented in Sub-Task 3
router.post('/register', (_req, res) => {
  res.status(501).json({ error: 'Not implemented yet' });
});

router.post('/login', (_req, res) => {
  res.status(501).json({ error: 'Not implemented yet' });
});

router.post('/logout', (_req, res) => {
  res.status(501).json({ error: 'Not implemented yet' });
});

router.get('/me', (_req, res) => {
  res.status(501).json({ error: 'Not implemented yet' });
});

module.exports = router;
