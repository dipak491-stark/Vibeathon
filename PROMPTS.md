# Development Prompts Log (`PROMPTS.md`)

This file records the actual prompts and key architectural decisions used during the **Stark Vibe-a-Thon 2026** 90-minute competition.

---

## Prompt 1: Master Development Prompt & Competition Rules
- **Time:** 10:36 – 12:08 IST
- **Purpose:** Established the 5-phase engineering workflow (Understand → Think & Plan → Develop → Test → Final Submission), repository tracking rules (`PROMPTS.md`, `README.md`, incremental commits), and the 90-minute time constraint.

## Prompt 2: Official Problem Statement
- **Time:** 16:29 IST (90-minute timer started; ends 17:59 IST)
- **Prompt:**
  > Topic: Design a solution to improve restaurant table reservations and seating management.
- **Purpose:** Analyzed the problem statement, identified target users (Restaurant Host/Floor Manager and Diners/Guests), defined core functional requirements (interactive floor plan, smart reservation & conflict detection, walk-in waitlist, live operations dashboard, guest self-booking portal), and selected the zero-friction Node.js v24 (`node:sqlite` + Express + React + TypeScript + Tailwind CSS) stack.

## Prompt 3: Initial Project Setup & Documentation
- **Time:** 16:31 IST
- **Purpose:** Created `.gitignore`, root `package.json`, `README.md`, `PROMPTS.md`, and initialized the `server/` (Express + TypeScript + `node:sqlite`) and `client/` (Vite + React + TypeScript + Tailwind CSS) workspace structure.

## Prompt 4: Core Backend & Frontend Implementation
- **Time:** 16:33 – 16:40 IST
- **Purpose:** Implemented SQLite schema, realistic shift seed data, time-overlap conflict detection, best-fit table matching, REST API routes (`/api/tables`, `/api/availability`, `/api/reservations`, `/api/waitlist`, `/api/analytics`, `/api/demo/reset`), and the React UI (`FloorPlan`, `ReservationsPanel`, `WaitlistPanel`, `GuestPortal`). Verified full TypeScript + Vite production build (`npm run build`) and pushed initial milestone commit.

## Prompt 5: End-to-End QA Testing & Final Submission
- **Time:** 16:42 – 16:46 IST
- **Purpose:** Verified live API & frontend HTTP 200, invalid input validation (HTTP 400), reservation creation & lookup, seat → complete status transitions, waitlist best-fit seating, table CRUD, and demo reset. Updated `README.md` and `PROMPTS.md` and pushed final submission to `main`.

## Prompt 6: Final Competition-Readiness Verification
- **Time:** 16:55 – 17:00 IST
- **Purpose:** Executed full Chrome browser UI verification across Floor Plan, Reservations, Walk-in Waitlist, Guest Booking Portal, and Demo Reset; verified reservation overlap (`HTTP 409`) and capacity (`HTTP 409`) validation; verified clean backend logs and production build (`npm run build`); updated `README.md` and `PROMPTS.md` and pushed final commit to `origin/main`.

---

## Key Technical Decisions & Problem-Solving Approach

### 1. Why React + Vite Was Selected
- **Problem being solved:** Building two distinct, responsive interfaces—a real-time **Host Console** (Floor Plan, Reservations, Waitlist, KPIs) and a **Guest Booking Portal**—with instant state updates and zero page reloads.
- **Approach selected:** Scaffolded a TypeScript React 19 SPA with Vite (`client/vite.config.ts` proxying `/api` to `http://localhost:4000`), styled with Tailwind CSS v4 and `lucide-react` icons, split into focused components (`FloorPlan.tsx`, `ReservationsPanel.tsx`, `WaitlistPanel.tsx`, `GuestPortal.tsx`).
- **Why suitable for a 90-minute competition:** Vite provides sub-second HMR and zero-config TypeScript/JSX compilation, while the `/api` dev proxy eliminates CORS friction and speeds up UI iteration.

### 2. Why Node.js + Express Was Selected
- **Problem being solved:** Serving a clean REST API for tables, availability, reservations, waitlist, analytics, and demo reset while enforcing business rules (overlap checks, capacity limits, status transitions) on the server.
- **Approach selected:** Built a lightweight Express server in TypeScript (`server/src/index.ts`, `server/src/routes.ts`) executed directly via `tsx watch` in development and compiled with `tsc` for production.
- **Why suitable for a 90-minute competition:** Node.js v24 was already installed on the machine (whereas Python was not), and Express requires minimal boilerplate—allowing all endpoints and validation logic to be written and tested in minutes.

### 3. Why SQLite Was Selected Instead of PostgreSQL
- **Problem being solved:** Persisting relational data (`restaurant_tables`, `reservations` with foreign key `table_id`, and `waitlist`) across requests and restarts without external database setup.
- **Approach selected:** Used Node.js v24's built-in `node:sqlite` (`DatabaseSync` in `server/src/db.ts`) with WAL mode (`PRAGMA journal_mode = WAL`) and foreign keys enabled (`PRAGMA foreign_keys = ON`), storing data in `server/data/tableflow.db`.
- **Why suitable for a 90-minute competition:** Zero installation, zero service configuration, and zero native C++ build dependencies (avoiding `node-gyp`/Python build issues on Windows) while still supporting real SQL constraints and relational queries.

### 4. How the Smart Table Allocation Algorithm Works
- **Problem being solved:** Assigning incoming reservations to an appropriate table without wasting large tables (e.g., seating 2 guests at an 8-top when a 2-top is free).
- **Approach selected:** In `findAvailableTablesForSlot()` (`server/src/routes.ts`), tables are queried with `WHERE capacity >= ? ORDER BY capacity ASC, id ASC` and filtered by `zonePreference` (unless `'Any'`). After removing tables with overlapping reservations, the first remaining table (`availableTables[0]`) is selected—guaranteeing the smallest sufficient capacity ("best-fit").
- **Why suitable for a 90-minute competition:** Simple, deterministic SQL ordering + array filtering that delivers optimal seat utilization without complex bin-packing or heuristic solvers.

### 5. How Overlapping Reservation Conflicts Are Detected
- **Problem being solved:** Preventing double-bookings on the same table within an active dining window.
- **Approach selected:** `toMinutes()` converts `HH:MM` time slots into minutes since midnight, and `intervalsOverlap(startA, durA, startB, durB)` checks `startA < startB + durB && startB < startA + durA` (default `durationMinutes = 90`) against all `confirmed` or `seated` reservations on the same `date`. If no non-conflicting table exists (or a requested `tableId` has a conflict), `POST /api/reservations` returns `HTTP 409` with a helpful message (including suggesting `'Any'` zone if another zone has availability).
- **Why suitable for a 90-minute competition:** Half-open interval comparison is concise, exact, and avoids edge-case bugs when back-to-back reservations touch at boundaries (e.g., `18:00–19:30` and `19:30–21:00`).

### 6. How Table Capacity Validation Works
- **Problem being solved:** Rejecting invalid party sizes and preventing parties from being assigned to tables that are too small.
- **Approach selected:** Enforced at three layers:
  1. **Database schema (`server/src/db.ts`)**: `CHECK (capacity >= 1 AND capacity <= 20)` on `restaurant_tables` and `CHECK (party_size >= 1 AND party_size <= 20)` on `reservations` and `waitlist`.
  2. **API validation (`server/src/routes.ts`)**: `POST /api/reservations`, `POST /api/tables`, and `POST /api/waitlist` validate integer bounds (`1–20`), returning `HTTP 400` on invalid input. `findAvailableTablesForSlot()` and `POST /api/waitlist/:id/seat` filter `capacity >= partySize`, returning `HTTP 409` when no table is large enough.
  3. **Frontend forms**: HTML `min`/`max` constraints and party-size selectors matching table capacities.
- **Why suitable for a 90-minute competition:** Layered validation ensures invalid data is caught immediately with clear HTTP status codes and user-facing error toasts.

### 7. How the Waiting List Assigns Available Tables
- **Problem being solved:** Seating walk-in parties quickly while respecting party size and seating zone preferences.
- **Approach selected:** `POST /api/waitlist/:id/seat` (`server/src/routes.ts`) queries `restaurant_tables WHERE status = 'available' AND capacity >= ? ORDER BY capacity ASC, id ASC`. If `zonePreference !== 'Any'`, it prefers the smallest available table in that zone (`candidates.find((t) => t.zone === zonePref)`), falling back to `candidates[0]` if the preferred zone is full. It then atomically marks the waitlist entry `seated` and updates the table to `occupied` with `current_party` and `seated_at`. If no table fits, it returns `HTTP 409`.
- **Why suitable for a 90-minute competition:** Gives hosts a reliable 1-click **Seat Best Table** action that handles both zone preferences and fallback seating cleanly.

### 8. How Reservation Status Transitions Update Table Availability
- **Problem being solved:** Keeping the live floor plan and KPIs synchronized as guests arrive, finish dining, cancel, or no-show.
- **Approach selected:** `PATCH /api/reservations/:id/status` (`server/src/routes.ts`) updates both the reservation and its linked `table_id`:
  - `seated` → marks the table `occupied`, sets `current_party` and `seated_at`.
  - `completed` → marks the table `cleaning` and clears `current_party` and `seated_at` so staff know to bus it before marking it `available`.
  - `cancelled` or `no_show` → if the table is currently `reserved` for that guest, resets it to `available` and clears `current_party`.
  - Additionally, when a reservation is created for today (`getTodayDate()`) and its assigned table is `available`, `POST /api/reservations` marks the table `reserved` for immediate host visibility.
- **Why suitable for a 90-minute competition:** Eliminates manual double-entry for the host—one click on a reservation automatically drives floor plan statuses and dashboard occupancy metrics.
