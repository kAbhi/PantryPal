# PantryPal

A mobile-first grocery inventory management web app. Track your pantry items by status (in-use, running low, finished) with a guided onboarding flow.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14 (App Router, TypeScript, Tailwind CSS) — deployed on Vercel |
| Backend | Node.js + Express (plain JavaScript) — deployed on Render |
| Storage | JSON files in a GitHub repo via the GitHub Contents REST API |
| Auth | JWT in HTTP-only cookies (backend) + readable session cookie (Edge middleware); passwords hashed with bcrypt |

## Project Structure

```
PantryPal/
├── frontend/     # Next.js TypeScript app
├── backend/      # Express API server
├── data/
│   ├── users.json      # Registered users
│   └── pantries.json   # All pantry items
└── pantry-pal-plan.md  # Design & implementation plan
```

## Local Development

### Prerequisites

- Node.js 18+
- npm 9+
- A GitHub PAT with `repo` scope (read/write access to this repo)

### 1. Backend

```bash
cd backend

# Copy env template and fill in values
cp .env.example .env
# Edit .env — set GITHUB_PAT, GITHUB_OWNER, GITHUB_REPO, JWT_SECRET, FRONTEND_URL

npm install
npm start
# → Listening on http://localhost:3001
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
# → Open http://localhost:3000
```

## Environment Variables

All backend configuration lives in `backend/.env` (copy from `backend/.env.example`).

| Variable | Required | Description |
|---|---|---|
| `GITHUB_PAT` | ✅ | Personal Access Token with `repo` read/write scope |
| `GITHUB_OWNER` | ✅ | GitHub username or org that owns the data repo |
| `GITHUB_REPO` | ✅ | Repository name where `data/` files are stored |
| `GITHUB_BRANCH` | — | Branch to read/write from (default: `main`) |
| `JWT_SECRET` | ✅ | Long random secret for signing JWTs |
| `FRONTEND_URL` | ✅ | Frontend origin for CORS (e.g. `http://localhost:3000`) |

## API Endpoints

### Auth

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/auth/register` | Register a new user |
| `POST` | `/api/auth/login` | Log in, receive JWT cookie |
| `POST` | `/api/auth/logout` | Clear JWT cookie |
| `GET` | `/api/auth/me` | Return current user (requires auth) |

### Pantry _(all require auth)_

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/pantry` | List all items for the current user |
| `POST` | `/api/pantry` | Add a new item |
| `PATCH` | `/api/pantry/:id` | Update an item (status, quantity, etc.) |
| `DELETE` | `/api/pantry/:id` | Delete an item |
| `POST` | `/api/pantry/bulk` | Bulk-add items (used by onboarding flow) |

## Data Files

The `data/` directory holds the JSON source-of-truth files. They are read and written via the GitHub Contents API — no database required.

- `data/users.json` — array of registered users
- `data/pantries.json` — array of pantry items (all users combined, filtered by `userId` at query time)

> **Note:** Concurrent writes can cause race conditions. This is acceptable for single-user personal use.

## Deployment

### GitHub PAT Setup

1. Go to **GitHub Settings → Developer Settings → Personal Access Tokens → Fine-grained tokens**
2. Create a new token scoped to **this repository only**
3. Grant **Read and Write** access to **Contents**
4. Copy the token — you'll use it as `GITHUB_PAT` on Render

### Backend (Render)

1. Create a new **Web Service** on [Render](https://render.com) pointing to this repository
2. Set the **Root Directory** to `backend/`
3. Build command: `npm install`
4. Start command: `node src/index.js`
5. Set the following environment variables:

| Variable | Value |
|---|---|
| `GITHUB_PAT` | Your fine-grained PAT from the step above |
| `GITHUB_OWNER` | GitHub username or org that owns this repo |
| `GITHUB_REPO` | Repository name (e.g. `PantryPal`) |
| `GITHUB_BRANCH` | `main` |
| `JWT_SECRET` | A long random string (e.g. `openssl rand -hex 32`) |
| `FRONTEND_URL` | Your Vercel frontend URL (set after deploying frontend) |

> The `backend/render.yaml` file documents this configuration for reference; Render will also detect it automatically when using Infrastructure as Code.

### Frontend (Vercel)

1. Import this repository on [Vercel](https://vercel.com)
2. Set the **Root Directory** to `frontend/`
3. Set the following environment variables:

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_API_URL` | Your Render backend URL (e.g. `https://pantrypal-backend.onrender.com`) |
| `JWT_SECRET` | **Must be the exact same value** as `JWT_SECRET` on Render — used by the Edge proxy to verify session cookies locally. Never prefix with `NEXT_PUBLIC_`. |

> **How it works:** The browser calls the Render API directly with `credentials: 'include'` (sending the httpOnly `token` cookie for authentication). After each login/register/onboarding-complete call, the frontend writes the signed `session` JWT directly onto the Vercel domain via `document.cookie`. The Edge proxy (`src/proxy.ts`) reads this Vercel-domain cookie on every protected-route navigation and verifies it locally using `JWT_SECRET` — no network call needed.

> Copy `frontend/.env.example` to `frontend/.env.local` for local development. Set `NEXT_PUBLIC_API_URL=http://localhost:3001` and `JWT_SECRET=<same value as backend .env>`.

