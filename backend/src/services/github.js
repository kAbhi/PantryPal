'use strict';

/**
 * GitHub Contents API adapter.
 *
 * All data access goes through this module. It talks to the GitHub Contents
 * REST API using a Personal Access Token (PAT) stored in environment variables.
 *
 * Required env vars:
 *   GITHUB_PAT    — Personal Access Token with repo read/write scope
 *   GITHUB_OWNER  — Repository owner (user or org)
 *   GITHUB_REPO   — Repository name
 *   GITHUB_BRANCH — Branch to read/write (defaults to 'main')
 */

const BASE_URL = 'https://api.github.com';

function getConfig() {
  const { GITHUB_PAT, GITHUB_OWNER, GITHUB_REPO, GITHUB_BRANCH = 'main' } = process.env;
  if (!GITHUB_PAT)    throw new Error('Missing env var: GITHUB_PAT');
  if (!GITHUB_OWNER)  throw new Error('Missing env var: GITHUB_OWNER');
  if (!GITHUB_REPO)   throw new Error('Missing env var: GITHUB_REPO');
  return { GITHUB_PAT, GITHUB_OWNER, GITHUB_REPO, GITHUB_BRANCH };
}

function commonHeaders(pat) {
  return {
    Authorization: `Bearer ${pat}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'PantryPal',
    'X-GitHub-Api-Version': '2022-11-28',
  };
}

/**
 * Reads a JSON file from the GitHub repo.
 *
 * @param {string} filePath - e.g. 'data/users.json'
 * @returns {Promise<{ data: any, sha: string }>}
 */
async function readFile(filePath) {
  const { GITHUB_PAT, GITHUB_OWNER, GITHUB_REPO, GITHUB_BRANCH } = getConfig();
  const url = `${BASE_URL}/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${filePath}?ref=${GITHUB_BRANCH}`;

  const res = await fetch(url, { headers: commonHeaders(GITHUB_PAT) });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(
      `GitHub readFile failed for '${filePath}': HTTP ${res.status} ${res.statusText} — ${body}`
    );
  }

  const json = await res.json();
  // content is base64-encoded with newlines; Buffer handles that correctly
  const data = JSON.parse(Buffer.from(json.content, 'base64').toString('utf8'));
  return { data, sha: json.sha };
}

/**
 * Writes (overwrites) a JSON file in the GitHub repo.
 *
 * @param {string} filePath - e.g. 'data/users.json'
 * @param {any} newData - value to serialise and store
 * @param {string} sha - current blob SHA (required by GitHub API for updates)
 * @returns {Promise<any>} - GitHub API response body
 */
async function writeFile(filePath, newData, sha) {
  const { GITHUB_PAT, GITHUB_OWNER, GITHUB_REPO, GITHUB_BRANCH } = getConfig();
  const url = `${BASE_URL}/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${filePath}`;

  const content = Buffer.from(JSON.stringify(newData, null, 2)).toString('base64');
  const body = JSON.stringify({
    message: `chore: update ${filePath}`,
    content,
    sha,
    branch: GITHUB_BRANCH,
  });

  const res = await fetch(url, {
    method: 'PUT',
    headers: { ...commonHeaders(GITHUB_PAT), 'Content-Type': 'application/json' },
    body,
  });

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(
      `GitHub writeFile failed for '${filePath}': HTTP ${res.status} ${res.statusText} — ${errBody}`
    );
  }

  return res.json();
}

/**
 * Reads a file, applies an update function, then writes the result back.
 * This is the primary function callers should use to avoid SHA mismatch errors.
 *
 * @param {string} filePath - e.g. 'data/pantries.json'
 * @param {(data: any) => any} updateFn - receives current data, returns new data
 * @returns {Promise<any>} - the new data that was written
 */
async function updateFile(filePath, updateFn) {
  const { data, sha } = await readFile(filePath);
  const newData = await updateFn(data);
  await writeFile(filePath, newData, sha);
  return newData;
}

module.exports = { readFile, writeFile, updateFile };
