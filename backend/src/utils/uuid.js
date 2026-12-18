'use strict';

const { v4: uuidv4 } = require('uuid');

/**
 * Generate a UUID v4 string.
 * @returns {string}
 */
function generateId() {
  return uuidv4();
}

module.exports = { generateId };
