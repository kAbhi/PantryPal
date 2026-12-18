# PantryPal — Design & Implementation Plan

## Top-Level Overview

PantryPal is a mobile-first grocery inventory management web application. Each user has their own private pantry and can track items by status (in-use, running low, finished) and quantity. The system supports a guided onboarding flow for seeding an initial pantry state.

**Tech Stack:**
- **Frontend:** Next.js (TypeScript), deployed on Vercel
- **Backend:** Node.js + Express (plain JavaScript), deployed on Render
- **Storage:** A single JSON file per logical dataset, stored in a GitHub repository and read/written via the GitHub Contents REST API using a Personal Access Token (PAT)
- **Auth:** JWT stored in HTTP-only cookies; passwords hashed with bcrypt

**Scope:**
- User registration (name, phone, password) and login with specific error messages
- Guided onboarding flow to seed initial pantry inventory
- Full pantry CRUD with status and quantity tracking
- Mobile-first UI

**Non-Goals (this phase):**
- Shared/household pantries
- OTP or two-factor verification
- Real-time sync / WebSockets
- MCP server integration (architecture is designed to support it later)

---

## Storage Architecture Decision

### Recommendation: GitHub JSON files via Contents API (as requested)

The user has explicitly chosen GitHub JSON file storage using the GitHub Contents REST API. This is viable for a personal/low-concurrency prototype.

**Data files in the repo (under a `data/` directory):**

| File | Purpose |
|---|---|
| `data/users.json` | All registered users |
| `data/pantries.json` | All pantry items for all users |

**Write strategy:** Read the current file (GET `/contents/data/users.json`) to get the current `sha`, compute the new content, then PUT with the new content and `sha` to overwrite atomically.

**Limitations to document:**
- No true transactions — concurrent writes from two requests could cause a race condition. Acceptable for single-user personal use.
- GitHub API rate limit: 5,000 requests/hour per PAT. Acceptable for this use case.
- Not suitable for high-concurrency production use.

**Future upgrade path:** Swap the GitHub file adapter for a Supabase or PlanetScale adapter without changing any business logic, since all storage I/O is isolated behind a data-access layer.

---

## Data Schema

### `data/users.json`

```json
{
  "users": [
    {
      "id": "uuid-v4",
      "name": "Aditi Srivastava",
      "phone": "9876543210",
      "passwordHash": "$2b$10$...",
      "createdAt": "2026-12-18T09:00:00.000Z",
      "onboardingComplete": false
    }
  ]
}
```

**Field notes:**
- `id`: UUID v4, generated on registration
- `phone`: stored as a plain string (no formatting); used as the unique login identifier
- `passwordHash`: bcrypt hash (cost factor 10)
- `onboardingComplete`: `false` after registration; set to `true` after the guided onboarding flow is finished

### `data/pantries.json`

```json
{
  "items": [
    {
      "id": "uuid-v4",
      "userId": "uuid-v4",
      "name": "Basmati Rice",
      "category": "Grains",
      "quantity": 2,
      "unit": "kg",
      "status": "in-use",
      "updatedAt": "2026-12-18T09:00:00.000Z"
    }
  ]
}
```

**Status enum:** `"in-use"` | `"running-low"` | `"finished"` | `"restocked"`

**Category enum (default set, extensible):**
`Grains` | `Dairy` | `Produce` | `Proteins` | `Spices & Condiments` | `Beverages` | `Snacks` | `Frozen` | `Household` | `Other`

**Field notes:**
- `userId`: foreign key linking to `users.json`
- `quantity` + `unit` are separate fields — e.g. `2` + `"kg"`, `6` + `"cans"`
- `updatedAt`: ISO timestamp updated on every status or quantity change

---

## User Workflows

### 1. Registration Flow
1. User opens the app → sees the Landing/Welcome screen
2. Taps "Create Account"
3. Fills in: Full Name, Phone Number, Password (+ Confirm Password)
4. Submits → backend creates user record, returns JWT cookie
5. Redirected to **Guided Onboarding** (first-time only)

### 2. Login Flow
1. User opens app → sees Landing/Welcome screen
2. Taps "Sign In"
3. Enters Phone Number + Password
4. Backend checks:
   - Phone not found → `"No account found with this phone number"`
   - Phone found, password wrong → `"Incorrect password"`
   - Success → JWT cookie set, redirect to **Pantry Dashboard**

### 3. Guided Onboarding Flow (first login only)
1. Welcome card: "Let's set up your pantry!"
2. User steps through category screens one at a time (Grains → Dairy → Produce → …)
3. On each category screen: a grid of common items for that category with a checkbox-style tap
4. For each selected item: a small inline form slides in to set initial quantity + unit
5. "Skip category" option available on each screen
6. Final summary screen: review all selected items → "Finish Setup"
7. Backend marks `onboardingComplete: true` and saves all items
8. Redirected to **Pantry Dashboard**

### 4. Pantry Dashboard Flow
1. View all pantry items grouped by category or filtered by status
2. Tap an item → opens **Item Detail / Edit Sheet**
3. Tap "+" button → opens **Add Item Form**
4. Status change: tap a status chip on the item card → updates status inline
5. Quantity update: in Item Detail Sheet, adjust quantity with +/- buttons or direct input

### 5. Status Update Flow
- From the dashboard, each item card has a status indicator
- Tap the status → bottom sheet or inline dropdown with options: In Use, Running Low, Finished, Restocked
- Selecting "Restocked" prompts a quantity update field
- Confirm → API call → item card updates immediately (optimistic UI)

### 6. Logout Flow
- Tap avatar/profile icon → "Sign Out"
- Backend clears JWT cookie → redirect to Landing screen

---

## Screens & Pages

### Frontend Routes (Next.js App Router)

| Route | Component | Description |
|---|---|---|
| `/` | `LandingPage` | Welcome screen with Sign In / Create Account CTAs |
| `/register` | `RegisterPage` | Registration form |
| `/login` | `LoginPage` | Login form with specific error messages |
| `/onboarding` | `OnboardingPage` | Guided pantry setup (category stepper) |
| `/pantry` | `PantryDashboard` | Main inventory view — protected route |
| `/pantry/add` | `AddItemPage` | Add a new item form — protected route |

### Screen Descriptions

**`/` — Landing Page**
- App name + tagline
- Two CTAs: "Sign In" and "Create Account"
- Mobile-centered card layout

**`/register` — Register Page**
- Fields: Full Name, Phone Number, Password, Confirm Password
- Inline validation (phone format, password match)
- Submit → creates account and sets cookie
- Link back to Sign In

**`/login` — Login Page**
- Fields: Phone Number, Password
- Server-side error message displayed below the form (not generic — specific per error type)
- Link to Create Account

**`/onboarding` — Guided Onboarding**
- Step indicator (e.g. "Step 2 of 9")
- Category name + icon header
- Grid of common item tiles (tap to select/deselect)
- Selected item expands inline to show Quantity + Unit inputs
- Bottom navigation: "Skip" and "Next →"
- Final step: summary list with item count per category → "Finish Setup"

**`/pantry` — Pantry Dashboard**
- Top bar: search input + filter chips (All / In Use / Running Low / Finished)
- Items grouped by category with collapsible sections
- Each item card shows: name, quantity + unit, status badge, "last updated" time
- FAB (Floating Action Button) "+" to add item
- Status chip on card is tappable → opens status picker bottom sheet
- Empty state illustration when pantry is empty

**`/pantry/add` — Add Item Page**
- Fields: Item Name, Category (dropdown), Quantity, Unit, Status (defaults to "in-use")
- Submit → adds to pantry → returns to dashboard

**Item Detail Bottom Sheet (overlay, not a route)**
- Opens when item card body (not status chip) is tapped
- Shows all fields in editable form
- Delete item button (with confirmation)
- Save changes button

---

## API Endpoints

Base URL: `https://<render-service>.onrender.com/api`

### Auth Endpoints

| Method | Path | Description |
|---|---|---|
| `POST` | `/auth/register` | Register a new user |
| `POST` | `/auth/login` | Log in and set JWT cookie |
| `POST` | `/auth/logout` | Clear JWT cookie |
| `GET` | `/auth/me` | Verify current session and return user info |

**`POST /auth/register`**
- Body: `{ name, phone, password }`
- Validates phone is not already registered
- Hashes password with bcrypt (cost 10)
- Creates user in `users.json` via GitHub API
- Sets JWT HTTP-only cookie
- Returns: `{ id, name, phone, onboardingComplete }`

**`POST /auth/login`**
- Body: `{ phone, password }`
- Looks up user by phone
- If not found: `{ error: "No account found with this phone number" }` (401)
- If password wrong: `{ error: "Incorrect password" }` (401)
- Sets JWT HTTP-only cookie
- Returns: `{ id, name, phone, onboardingComplete }`

**`POST /auth/logout`**
- Clears JWT cookie
- Returns: `{ message: "Logged out" }`

**`GET /auth/me`**
- Reads JWT from cookie, verifies, returns user object (no password hash)

### Pantry Endpoints (all protected — require valid JWT cookie)

| Method | Path | Description |
|---|---|---|
| `GET` | `/pantry` | Get all items for the authenticated user |
| `POST` | `/pantry` | Add a single new item |
| `PUT` | `/pantry/:id` | Update an item (status, quantity, any field) |
| `DELETE` | `/pantry/:id` | Delete an item |
| `POST` | `/pantry/bulk` | Bulk-create items (used by onboarding flow) |

**`GET /pantry`**
- Reads `pantries.json`, filters by `userId` from JWT
- Returns array of items sorted by category then name

**`POST /pantry`**
- Body: `{ name, category, quantity, unit, status }`
- Generates UUID, sets `updatedAt`
- Appends to `pantries.json` via GitHub API
- Returns the created item

**`PUT /pantry/:id`**
- Body: any subset of `{ name, category, quantity, unit, status }`
- Validates item belongs to authenticated user (403 if not)
- Merges fields, updates `updatedAt`
- Returns updated item

**`DELETE /pantry/:id`**
- Validates item belongs to authenticated user (403 if not)
- Removes item from array in `pantries.json`
- Returns `{ message: "Deleted" }`

**`POST /pantry/bulk`**
- Body: `{ items: [{ name, category, quantity, unit, status }] }`
- Used exclusively by the onboarding flow
- Bulk-inserts all items in a single GitHub API write
- Also sets `onboardingComplete: true` on the user record
- Returns array of created items

---

## Project Structure

```
PantryPal/
├── frontend/                    # Next.js (TypeScript)
│   ├── src/
│   │   ├── app/                 # App Router pages
│   │   │   ├── page.tsx         # / Landing
│   │   │   ├── login/page.tsx
│   │   │   ├── register/page.tsx
│   │   │   ├── onboarding/page.tsx
│   │   │   └── pantry/
│   │   │       ├── page.tsx     # Dashboard
│   │   │       └── add/page.tsx
│   │   ├── components/          # Shared UI components
│   │   │   ├── ItemCard.tsx
│   │   │   ├── StatusPicker.tsx
│   │   │   ├── ItemDetailSheet.tsx
│   │   │   ├── OnboardingStep.tsx
│   │   │   └── ProtectedRoute.tsx
│   │   ├── lib/
│   │   │   ├── api.ts           # Typed fetch wrappers for backend API
│   │   │   └── types.ts         # Shared TypeScript interfaces
│   │   └── middleware.ts        # Next.js middleware for route protection
│   ├── package.json
│   ├── tsconfig.json
│   └── next.config.ts
│
├── backend/                     # Node.js + Express (plain JavaScript)
│   ├── src/
│   │   ├── index.js             # Express app entry point
│   │   ├── routes/
│   │   │   ├── auth.js
│   │   │   └── pantry.js
│   │   ├── middleware/
│   │   │   └── auth.js          # JWT cookie verification middleware
│   │   ├── services/
│   │   │   ├── github.js        # GitHub Contents API adapter (read/write JSON)
│   │   │   ├── users.js         # User CRUD using github.js
│   │   │   └── pantry.js        # Pantry CRUD using github.js
│   │   └── utils/
│   │       └── uuid.js          # UUID v4 generator
│   ├── package.json
│   └── .env.example
│
├── data/                        # JSON data files (source of truth in GitHub repo)
│   ├── users.json
│   └── pantries.json
│
└── pantry-pal-plan.md           # This file
```

---

## Implementation Sub-Tasks

### Sub-Task 1 — Repository & Project Scaffolding
**Status:** `[ ] pending`

**Intent:** Set up the monorepo structure, install dependencies, and configure tooling so both frontend and backend can be developed and run locally.

**Expected Outcomes:**
- `frontend/` is a working Next.js 14 (App Router) TypeScript project
- `backend/` is a working Express.js plain-JavaScript project
- Both have their `package.json` files with correct dependencies
- `data/users.json` and `data/pantries.json` exist with empty initial structure
- `.gitignore`, `.env.example`, and `README.md` created at root
- Both apps run locally without errors

**Todo List:**
1. Scaffold `frontend/` with `create-next-app` (TypeScript, App Router, Tailwind CSS)
2. Scaffold `backend/` with `npm init`, install Express, jsonwebtoken, bcryptjs, cors, cookie-parser, dotenv, uuid
3. Create `data/users.json` and `data/pantries.json` with empty `{ "users": [] }` / `{ "items": [] }` structures
4. Create root `.gitignore` covering `node_modules`, `.env`, `.next`, `dist`
5. Create `backend/.env.example` with required env var names: `GITHUB_PAT`, `GITHUB_OWNER`, `GITHUB_REPO`, `GITHUB_BRANCH`, `JWT_SECRET`, `FRONTEND_URL`
6. Create root `README.md` with project overview and local dev instructions

**Relevant Context:** No existing code. Greenfield.

---

### Sub-Task 2 — GitHub Storage Adapter (Backend)
**Status:** `[ ] pending`

**Intent:** Build the reusable `github.js` service that all data access goes through. This is the most critical infrastructure piece — all CRUD operations depend on it.

**Expected Outcomes:**
- `backend/src/services/github.js` exports `readFile(path)` and `writeFile(path, data)` functions
- `readFile` calls `GET /repos/{owner}/{repo}/contents/{path}` and returns the parsed JSON
- `writeFile` calls `PUT /repos/{owner}/{repo}/contents/{path}` with the new content and the current SHA (for atomic overwrite)
- Functions throw descriptive errors on GitHub API failure
- Tested manually with a small JSON file

**Todo List:**
1. Implement `readFile(filePath)`: GET the file, decode base64 content, parse JSON, return `{ data, sha }`
2. Implement `writeFile(filePath, newData, sha)`: encode new JSON as base64, PUT to GitHub API with `sha`
3. Implement a helper `updateFile(filePath, updateFn)`: reads the file, calls `updateFn(data)` to get new data, then writes — this prevents accidental SHA mismatch errors
4. Set all GitHub API calls to use the PAT from `process.env.GITHUB_PAT` in the `Authorization: Bearer` header

**Relevant Context:** GitHub Contents API docs — `GET /repos/{owner}/{repo}/contents/{path}` and `PUT` with `{ message, content, sha }`.

---

### Sub-Task 3 — Auth Service & Routes (Backend)
**Status:** `[ ] pending`

**Intent:** Implement user registration, login, logout, and session verification using the GitHub storage adapter.

**Expected Outcomes:**
- `POST /api/auth/register` creates a user, returns JWT cookie
- `POST /api/auth/login` with specific error messages per failure type
- `POST /api/auth/logout` clears the cookie
- `GET /api/auth/me` verifies the JWT and returns user info
- `backend/src/middleware/auth.js` exports a middleware that protects routes

**Todo List:**
1. Create `backend/src/services/users.js` with `findByPhone(phone)`, `createUser(userData)`, `updateUser(id, fields)` using the GitHub adapter
2. Implement `POST /api/auth/register`: validate body, check phone uniqueness, hash password, create user, sign JWT, set HTTP-only cookie
3. Implement `POST /api/auth/login`: find by phone (401 "No account found…" if missing), compare bcrypt hash (401 "Incorrect password" if mismatch), sign JWT, set cookie
4. Implement `POST /api/auth/logout`: clear cookie, return 200
5. Implement `GET /api/auth/me`: verify JWT from cookie, return user (strip `passwordHash`)
6. Create JWT auth middleware in `backend/src/middleware/auth.js` — extracts and verifies JWT from cookie, attaches `req.user`

**Relevant Context:** Sub-Task 2 (GitHub adapter) must be complete first.

---

### Sub-Task 4 — Pantry Service & Routes (Backend)
**Status:** `[ ] pending`

**Intent:** Implement all pantry CRUD endpoints including the bulk-create endpoint used by the onboarding flow.

**Expected Outcomes:**
- All 5 pantry endpoints respond correctly and enforce ownership (userId from JWT must match item's userId)
- Bulk create saves all onboarding items in a single GitHub API write and marks `onboardingComplete: true`
- `GET /api/pantry` returns items sorted by category then name

**Todo List:**
1. Create `backend/src/services/pantry.js` with `getByUserId`, `addItem`, `updateItem`, `deleteItem`, `bulkAddItems` — all using the GitHub adapter
2. Implement `GET /api/pantry` route — filter, sort, return
3. Implement `POST /api/pantry` route — validate body, generate UUID, save
4. Implement `PUT /api/pantry/:id` route — verify ownership, merge fields, update `updatedAt`
5. Implement `DELETE /api/pantry/:id` route — verify ownership, remove from array
6. Implement `POST /api/pantry/bulk` route — bulk insert items + set `onboardingComplete` on user (two GitHub writes: pantries.json and users.json)

**Relevant Context:** Sub-Tasks 2 and 3 must be complete first.

---

### Sub-Task 5 — Next.js Foundation & Auth Pages (Frontend)
**Status:** `[ ] pending`

**Intent:** Set up the frontend foundation: shared types, the API client, route protection middleware, and the auth screens (Landing, Register, Login).

**Expected Outcomes:**
- `src/lib/types.ts` defines `User`, `PantryItem`, `ItemStatus`, `Category` interfaces
- `src/lib/api.ts` has typed fetch wrappers for all backend endpoints (with credentials: 'include' for cookies)
- Next.js middleware redirects unauthenticated users away from `/pantry` and `/onboarding`
- `/` renders a mobile-centered landing page with Sign In / Create Account buttons
- `/register` has a working form with inline validation and error display
- `/login` has a working form with server-side error messages shown clearly

**Todo List:**
1. Create `src/lib/types.ts` with all shared interfaces
2. Create `src/lib/api.ts` with `register()`, `login()`, `logout()`, `getMe()`, `getPantry()`, `addItem()`, `updateItem()`, `deleteItem()`, `bulkAddItems()` functions
3. Create `src/middleware.ts` to protect `/pantry` and `/onboarding` routes — redirect to `/login` if no session
4. Build `app/page.tsx` — Landing page
5. Build `app/register/page.tsx` — Registration form with client-side validation
6. Build `app/login/page.tsx` — Login form; display server error message from API response

**Relevant Context:** Backend must be running and accessible (or mocked) for end-to-end testing.

---

### Sub-Task 6 — Guided Onboarding Flow (Frontend)
**Status:** `[ ] pending`

**Intent:** Build the category-stepper onboarding screen that lets a new user quickly seed their pantry.

**Expected Outcomes:**
- `/onboarding` shows categories one at a time with a step indicator
- Each step has a grid of common items; tapping selects them (with a checkmark)
- Selected items show an inline quantity + unit input
- "Skip" and "Next" navigation works; "Finish Setup" on last step
- Finishing calls `POST /api/pantry/bulk` and redirects to `/pantry`
- If user has `onboardingComplete: true`, redirect to `/pantry` immediately

**Todo List:**
1. Define the `ONBOARDING_CATEGORIES` constant: an array of category objects, each with a name, icon, and list of common item names
2. Create `src/components/OnboardingStep.tsx` — renders item grid for one category
3. Build `app/onboarding/page.tsx` with step state, item selection state, and navigation logic
4. Implement inline quantity input that appears when an item is tapped
5. On "Finish Setup", assemble all selected items and call `bulkAddItems()` from `api.ts`
6. Handle loading and error states

**Relevant Context:** Sub-Task 5 must be complete first.

---

### Sub-Task 7 — Pantry Dashboard & Item Management (Frontend)
**Status:** `[ ] pending`

**Intent:** Build the main pantry dashboard and all item interaction surfaces (add, edit, status update, delete).

**Expected Outcomes:**
- `/pantry` loads and displays all user items grouped by category
- Filter chips (All / In Use / Running Low / Finished) correctly filter the list
- Status chip on each item card is tappable and updates status via API
- Item Detail Bottom Sheet opens on card tap — shows all fields, allows editing and deletion
- `/pantry/add` form works and returns to dashboard on success
- FAB navigates to `/pantry/add`
- Empty state shown when pantry is empty

**Todo List:**
1. Create `src/components/ItemCard.tsx` — shows item info, status badge, tappable status chip
2. Create `src/components/StatusPicker.tsx` — bottom sheet or modal with status options; "Restocked" shows quantity input
3. Create `src/components/ItemDetailSheet.tsx` — full edit form in a bottom sheet; includes delete with confirmation dialog
4. Build `app/pantry/page.tsx` — fetches items on mount, groups by category, renders with filter chips and FAB
5. Build `app/pantry/add/page.tsx` — controlled form; on submit calls `addItem()` and navigates back
6. Wire status chip tap to `StatusPicker` → on confirm call `updateItem()` → update local state optimistically

**Relevant Context:** Sub-Tasks 5 and 6 must be complete first.

---

### Sub-Task 8 — Deployment Configuration
**Status:** `[ ] pending`

**Intent:** Configure both apps for production deployment on Vercel (frontend) and Render (backend).

**Expected Outcomes:**
- `frontend/` deploys to Vercel successfully with `NEXT_PUBLIC_API_URL` env var pointing to Render service
- `backend/` deploys to Render successfully with all required env vars set
- CORS on the backend is configured to allow only the Vercel frontend origin
- JWT cookie is configured with `secure: true` and `sameSite: 'none'` for cross-origin cookie support (Vercel ↔ Render)

**Todo List:**
1. Add `vercel.json` to `frontend/` if needed for routing configuration
2. Set `NEXT_PUBLIC_API_URL` in Vercel environment settings (documented in README)
3. Create `backend/render.yaml` with service name, build command, start command
4. Update CORS config in `backend/src/index.js` to use `process.env.FRONTEND_URL` as the allowed origin with `credentials: true`
5. Update JWT cookie options: add `secure: true` (production only), `sameSite: 'none'` (required for cross-site cookies), `httpOnly: true`
6. Update README with deployment instructions

**Relevant Context:** Cross-origin cookies require `sameSite: 'none'` AND `secure: true`. The frontend on `*.vercel.app` and backend on `*.onrender.com` are different origins.

---

## MCP Server Integration Notes (Future Phase)

The architecture is designed with a future MCP server in mind:
- The backend's data-access layer (`services/github.js`, `services/users.js`, `services/pantry.js`) is fully decoupled from the HTTP layer — it can be called by an MCP server tool directly
- The API is RESTful and stateless, making it straightforward to wrap in MCP tool definitions
- The JWT auth middleware can be bypassed for internal MCP server calls using a shared secret or separate service account
- Dashboard generation in third-party apps would read from `GET /api/pantry` with appropriate auth
