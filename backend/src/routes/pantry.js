'use strict';

const { Router } = require('express');
const jwt = require('jsonwebtoken');
const requireAuth = require('../middleware/auth');
const {
  getByUserId,
  addItem,
  updateItem,
  deleteItem,
  bulkAddItems,
  VALID_STATUSES,
  VALID_CATEGORIES,
} = require('../services/pantry');
const { updateUser } = require('../services/users');

const router = Router();

// All pantry routes require authentication
router.use(requireAuth);

// GET / — list all items for the authenticated user
router.get('/', async (req, res, next) => {
  try {
    const items = await getByUserId(req.user.id);
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

// POST / — add a single item
router.post('/', async (req, res, next) => {
  try {
    const { name, category, quantity, unit, status } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'name is required' });
    }
    if (!VALID_CATEGORIES.includes(category)) {
      return res.status(400).json({ error: `category must be one of: ${VALID_CATEGORIES.join(', ')}` });
    }
    if (quantity === undefined || quantity === null || isNaN(Number(quantity)) || Number(quantity) <= 0) {
      return res.status(400).json({ error: 'quantity must be a positive number' });
    }
    if (!unit) {
      return res.status(400).json({ error: 'unit is required' });
    }
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: `status must be one of: ${VALID_STATUSES.join(', ')}` });
    }

    const item = await addItem(req.user.id, { name, category, quantity, unit, status });
    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
});

// POST /bulk — bulk-add items and mark onboarding complete
// Must be registered before PUT /:id / DELETE /:id to avoid route conflicts
router.post('/bulk', async (req, res, next) => {
  try {
    const { items } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'items must be a non-empty array' });
    }

    const createdItems = await bulkAddItems(req.user.id, items);
    const updatedUser = await updateUser(req.user.id, { onboardingComplete: true });
    // Re-sign the token with onboardingComplete: true so the frontend can
    // immediately overwrite the session cookie on vercel.app before navigating.
    const sessionToken = jwt.sign(
      { id: updatedUser.id, name: updatedUser.name, phone: updatedUser.phone, onboardingComplete: updatedUser.onboardingComplete },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );
    res.status(201).json({ items: createdItems, sessionToken, message: 'Pantry setup complete' });
  } catch (err) {
    next(err);
  }
});

// PUT /:id — update an item (partial update)
router.put('/:id', async (req, res, next) => {
  try {
    const { name, category, quantity, unit, status } = req.body;
    const fields = {};

    if (name !== undefined) fields.name = name;
    if (category !== undefined) {
      if (!VALID_CATEGORIES.includes(category)) {
        return res.status(400).json({ error: `category must be one of: ${VALID_CATEGORIES.join(', ')}` });
      }
      fields.category = category;
    }
    if (quantity !== undefined) {
      if (isNaN(Number(quantity)) || Number(quantity) <= 0) {
        return res.status(400).json({ error: 'quantity must be a positive number' });
      }
      fields.quantity = quantity;
    }
    if (unit !== undefined) fields.unit = unit;
    if (status !== undefined) {
      if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({ error: `status must be one of: ${VALID_STATUSES.join(', ')}` });
      }
      fields.status = status;
    }

    const item = await updateItem(req.params.id, req.user.id, fields);
    if (item === null) {
      return res.status(404).json({ error: 'Item not found or access denied' });
    }
    res.json({ item });
  } catch (err) {
    next(err);
  }
});

// DELETE /:id — remove an item
router.delete('/:id', async (req, res, next) => {
  try {
    const removed = await deleteItem(req.params.id, req.user.id);
    if (!removed) {
      return res.status(404).json({ error: 'Item not found or access denied' });
    }
    res.json({ message: 'Item deleted successfully' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
