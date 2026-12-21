'use strict';

/**
 * Pantry data-access service (uses github.js adapter).
 */

const { readFile, updateFile } = require('./github');
const { generateId } = require('../utils/uuid');

const FILE_PATH = 'data/pantries.json';

const VALID_STATUSES = ['in-use', 'running-low', 'finished', 'restocked'];
const VALID_CATEGORIES = [
  'Grains',
  'Dairy',
  'Produce',
  'Proteins',
  'Spices & Condiments',
  'Beverages',
  'Snacks',
  'Frozen',
  'Household',
  'Other',
];

/**
 * Get all pantry items for a user, sorted by category then name.
 * @param {string} userId
 * @returns {Promise<object[]>}
 */
async function getByUserId(userId) {
  const { data } = await readFile(FILE_PATH);
  return data.items
    .filter((item) => item.userId === userId)
    .sort((a, b) => {
      const catCmp = a.category.localeCompare(b.category);
      return catCmp !== 0 ? catCmp : a.name.localeCompare(b.name);
    });
}

/**
 * Add a single pantry item for a user.
 * @param {string} userId
 * @param {{ name: string, category: string, quantity: number|string, unit: string, status: string, lowStockThreshold?: number|null }} param1
 * @returns {Promise<object>}
 */
async function addItem(userId, { name, category, quantity, unit, status, lowStockThreshold = null }) {
  const newItem = {
    id: generateId(),
    userId,
    name,
    category,
    quantity: Number(quantity),
    unit,
    status,
    lowStockThreshold: lowStockThreshold !== null && lowStockThreshold !== undefined ? Number(lowStockThreshold) : null,
    updatedAt: new Date().toISOString(),
  };

  await updateFile(FILE_PATH, (data) => {
    data.items.push(newItem);
    return data;
  });

  return newItem;
}

/**
 * Update an existing pantry item by id (scoped to userId).
 * @param {string} id
 * @param {string} userId
 * @param {object} fields
 * @returns {Promise<object|null>}
 */
async function updateItem(id, userId, fields) {
  let updatedItem = null;

  await updateFile(FILE_PATH, (data) => {
    const index = data.items.findIndex((item) => item.id === id && item.userId === userId);
    if (index === -1) return data;
    const merged = { ...data.items[index], ...fields, updatedAt: new Date().toISOString() };
    if (fields.quantity !== undefined) merged.quantity = Number(fields.quantity);
    data.items[index] = merged;
    updatedItem = merged;
    return data;
  });

  return updatedItem;
}

/**
 * Delete a pantry item by id (scoped to userId).
 * @param {string} id
 * @param {string} userId
 * @returns {Promise<boolean>}
 */
async function deleteItem(id, userId) {
  let removed = false;

  await updateFile(FILE_PATH, (data) => {
    const before = data.items.length;
    data.items = data.items.filter((item) => !(item.id === id && item.userId === userId));
    removed = data.items.length < before;
    return data;
  });

  return removed;
}

/**
 * Bulk-add multiple pantry items for a user in a single write.
 * @param {string} userId
 * @param {Array<{ name: string, category: string, quantity: number|string, unit: string, status: string }>} items
 * @returns {Promise<object[]>}
 */
async function bulkAddItems(userId, items) {
  const now = new Date().toISOString();
  const newItems = items.map((item) => ({
    id: generateId(),
    userId,
    name: item.name,
    category: item.category,
    quantity: Number(item.quantity),
    unit: item.unit,
    status: item.status,
    lowStockThreshold: item.lowStockThreshold != null ? Number(item.lowStockThreshold) : null,
    updatedAt: now,
  }));

  await updateFile(FILE_PATH, (data) => {
    data.items.push(...newItems);
    return data;
  });

  return newItems;
}

module.exports = { getByUserId, addItem, updateItem, deleteItem, bulkAddItems, VALID_STATUSES, VALID_CATEGORIES };
