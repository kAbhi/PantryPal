'use strict';

/**
 * User CRUD service (uses github.js adapter).
 */

const bcrypt = require('bcryptjs');
const { readFile, updateFile } = require('./github');
const { generateId } = require('../utils/uuid');

const FILE_PATH = 'data/users.json';

/**
 * Returns a copy of the user without the passwordHash field.
 * @param {object} user
 * @returns {object}
 */
function sanitizeUser(user) {
  const { passwordHash: _pw, ...rest } = user;
  return rest;
}

/**
 * Find a user by phone number.
 * @param {string} phone
 * @returns {Promise<object|null>}
 */
async function findByPhone(phone) {
  const { data } = await readFile(FILE_PATH);
  const user = data.users.find((u) => u.phone === phone);
  return user || null;
}

/**
 * Find a user by ID.
 * @param {string} id
 * @returns {Promise<object|null>}
 */
async function findById(id) {
  const { data } = await readFile(FILE_PATH);
  const user = data.users.find((u) => u.id === id);
  return user || null;
}

/**
 * Create a new user, persist to GitHub, and return the sanitized user.
 * @param {{ name: string, phone: string, password: string }} param0
 * @returns {Promise<object>}
 */
async function createUser({ name, phone, password }) {
  const passwordHash = await bcrypt.hash(password, 10);
  const user = {
    id: generateId(),
    name,
    phone,
    passwordHash,
    createdAt: new Date().toISOString(),
    onboardingComplete: false,
  };

  await updateFile(FILE_PATH, (data) => {
    data.users.push(user);
    return data;
  });

  return sanitizeUser(user);
}

/**
 * Merge fields into an existing user, persist, and return the sanitized user.
 * @param {string} id
 * @param {object} fields
 * @returns {Promise<object>}
 */
async function updateUser(id, fields) {
  let updatedUser;

  await updateFile(FILE_PATH, (data) => {
    const index = data.users.findIndex((u) => u.id === id);
    if (index === -1) throw new Error(`User not found: ${id}`);
    data.users[index] = { ...data.users[index], ...fields };
    updatedUser = data.users[index];
    return data;
  });

  return sanitizeUser(updatedUser);
}

module.exports = { findByPhone, findById, createUser, updateUser };
