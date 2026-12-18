'use strict';

const { Router } = require('express');

const router = Router();

// Routes will be implemented in Sub-Task 4
router.get('/', (_req, res) => {
  res.status(501).json({ error: 'Not implemented yet' });
});

router.post('/', (_req, res) => {
  res.status(501).json({ error: 'Not implemented yet' });
});

router.post('/bulk', (_req, res) => {
  res.status(501).json({ error: 'Not implemented yet' });
});

router.patch('/:id', (_req, res) => {
  res.status(501).json({ error: 'Not implemented yet' });
});

router.delete('/:id', (_req, res) => {
  res.status(501).json({ error: 'Not implemented yet' });
});

module.exports = router;
