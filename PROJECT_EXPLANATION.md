# TableFlow — Complete Project Explanation Guide (For Java Developers)

Welcome! This guide explains the entire **TableFlow** application we built for **Stark Vibe-a-Thon 2026**. It is written specifically for a **Java developer** who is learning modern **React**, **TypeScript**, **Node.js**, **Express.js**, and **SQLite** full-stack architecture.

Every file path, function name, SQL query, API endpoint, and workflow in this document is verified directly against the actual source code in this repository.

---

## 1. Project Overview

### What is TableFlow?
**TableFlow** is a full-stack web application for **restaurant table reservations and live seating management**. It combines two interfaces in one application:
1. **Host Console** (for restaurant hosts and floor managers)
2. **Guest Booking Portal** (for diners booking or managing a reservation online)

### What Real-World Problem Does It Solve?
Restaurants commonly face four operational problems during busy shifts:
1. **Double-booking**: Two parties get promised the same table at overlapping times.
2. **Wasted seating capacity**: A 2-person party gets seated at a 6-person table when a 2-person table is free.
3. **Out-of-sync floor status**: The reservation list says a guest is booked, but nobody knows whether the physical table is `available`, `occupied`, `reserved`, or still `cleaning`.
4. **Disorganized walk-ins**: Walk-in guests wait at the door without clear wait-time estimates or quick assignment to the next free table.

### Who Uses This Application?
- **Restaurant Host / Floor Manager**: Monitors live floor occupancy, seats walk-ins, checks in reserved guests, marks tables as cleaning/ready, and manages the waitlist.
- **Guests / Diners**: Checks real-time available time slots, books a table online, receives an instant confirmation code (`TF-XXXX`), and looks up or cancels their booking.

### Complete Business Scenario (Example)
Imagine it is **7:00 PM (`19:00`)** on a Friday:
1. **Priya Sharma** booked a table for **4 guests** at `19:00` (`TF-1042`). Table `T3` (`Main Dining`, capacity `4`) is marked `reserved` with `"Priya Sharma (4) · 19:00"`.
2. Meanwhile, **Devika Menon** walks in without a reservation (`2 guests`, prefers `Patio`). The host adds her to the **Walk-in Waitlist** (`~10 min wait`).
3. **Priya** arrives at the door. The host searches `TF-1042` in **Reservations** and clicks **Seat**.
   - Reservation `TF-1042` changes from `confirmed` → `seated`.
   - Table `T3` automatically changes from `reserved` → `occupied`.
   - The **Floor Occupancy** KPI on the dashboard immediately increases.
4. When a `Patio` table (`P1`, capacity `2`) finishes cleaning, the host clicks **Seat Best Table** next to **Devika Menon** in the waitlist. TableFlow picks `P1` automatically, marks `P1` as `occupied`, and removes Devika from the active waiting queue.
5. Later, Priya finishes dining. The host clicks **Complete & Bus** on `TF-1042`. Reservation becomes `completed`, and `T3` becomes `cleaning`. Once wiped down, the host clicks **Mark Ready** on `T3`, making it `available` again.

---

## 2. Application Architecture

TableFlow uses a **Client–Server (SPA + REST API)** architecture:

| Layer | Technology | Role in TableFlow |
| :--- | :--- | :--- |
| **Frontend UI** | **React 19** + **TypeScript** | Renders interactive Host Console and Guest Portal in the browser |
| **Build Tool / Dev Server** | **Vite 8** (`client/vite.config.ts`) | Compiles TypeScript/JSX fast and proxies `/api/*` requests to port `4000` |
| **Styling** | **Tailwind CSS v4** + **Lucide Icons** | Utility-first dark theme UI (`bg-slate-950`, `amber-500` accents) |
| **Backend Runtime** | **Node.js v24** (`tsx` in dev) | Executes TypeScript server code without needing a separate JVM |
| **Web Framework** | **Express.js** (`server/src/index.ts`) | Handles HTTP routing, JSON parsing, CORS, and REST responses |
| **Database** | **SQLite** via built-in `node:sqlite` | Stores tables, reservations, and waitlist in `server/data/tableflow.db` |

### System Architecture Diagram

```mermaid
flowchart LR
    U["User (Host or Guest in Browser)"] --> R["React UI (localhost:5173)"]
    R -->|"fetch('/api/...')"| V["Vite Dev Proxy (/api -> :4000)"]
    V -->|"HTTP + JSON"| E["Express Backend (localhost:4000)"]
    E --> L["Business Logic (routes.ts: Best-Fit, Overlap Check, Status Sync)"]
    L -->|"Prepared SQL (DatabaseSync)"| DB[("SQLite (server/data/tableflow.db)")]
    DB -->|"Rows"| L
    L -->|"HTTP Status + JSON"| E
    E -->|"JSON Response"| R
    R -->|"setState -> Re-render"| U
```

### What Happens When a User Clicks a Button?
Example: Host clicks **Seat** on reservation `TF-1042`:
1. **React UI (`ReservationsPanel.tsx`)**: `onClick` calls `handleStatusUpdate(r, 'seated')`.
2. **API Client (`client/src/api.ts`)**: `api.updateReservationStatus(r.id, 'seated')` sends `PATCH /api/reservations/2/status` with JSON body `{"status":"seated"}`.
3. **Vite Proxy (`client/vite.config.ts`)**: Forwards `/api/reservations/2/status` to `http://localhost:4000/api/reservations/2/status`.
4. **Express Router (`server/src/routes.ts`)**: Matches `router.patch('/reservations/:id/status', ...)`.
5. **Validation & Business Logic**: Checks `status` is valid (`confirmed | seated | completed | cancelled | no_show`), fetches the reservation, updates `reservations.status = 'seated'`, and also updates `restaurant_tables` (`status = 'occupied'`, `current_party`, `seated_at`).
6. **JSON Response**: Returns `HTTP 200` with the updated reservation JSON.
7. **UI Update**: `ReservationsPanel` shows a success toast via `onNotify(...)` and calls `onRefresh()`, which re-fetches `/api/tables`, `/api/reservations`, `/api/waitlist`, and `/api/analytics` so every KPI and tab updates together.

---

## 3. Project Folder Structure

```text
Hackathon/
├── .gitignore                 # Excludes node_modules/, dist/, .env, *.db files
├── package.json               # Root scripts to run API + Web concurrently
├── README.md                  # Competition overview, setup, QA summary
├── PROMPTS.md                 # Chronological log of prompts & key technical decisions
├── PROJECT_EXPLANATION.md     # This learning guide
├── server/                    # Backend Express + SQLite application
│   ├── package.json           # Express, cors, tsx, typescript dependencies
│   ├── tsconfig.json          # TypeScript compiler config (NodeNext)
│   ├── data/                  # Created at runtime (gitignored); holds tableflow.db
│   └── src/
│       ├── index.ts           # Express app startup, DB init, seed call, port 4000
│       ├── db.ts              # node:sqlite DatabaseSync connection & SQL schema
│       ├── seed.ts            # Initial demo data (13 tables, 6 reservations, 2 waitlist)
│       ├── types.ts           # Backend TypeScript interfaces
│       └── routes.ts          # All REST endpoints + scheduling/capacity algorithms
└── client/                    # Frontend React + Vite + Tailwind application
    ├── package.json           # React, lucide-react, Tailwind v4, Vite dependencies
    ├── index.html             # Single HTML page with <div id="root"></div>
    ├── vite.config.ts         # Vite plugins & /api proxy to localhost:4000
    └── src/
        ├── main.tsx           # React entry point (mounts <App />)
        ├── index.css          # Tailwind v4 import & base dark theme styles
        ├── types.ts           # Frontend TypeScript interfaces matching API JSON
        ├── api.ts             # Typed fetch() wrapper for all backend endpoints
        ├── App.tsx            # Top bar, mode switcher, KPIs, Zone Load, tabs, toasts
        └── components/
            ├── FloorPlan.tsx          # Visual table grid, filters, walk-in & Add Table modals
            ├── ReservationsPanel.tsx  # Reservation list, search, New Reservation modal
            ├── WaitlistPanel.tsx      # Add walk-in form & active queue with Seat Best Table
            └── GuestPortal.tsx        # Guest self-booking flow & TF-XXXX lookup/cancel
```

### Key File Responsibilities & Impact
- **`package.json` (root)**: Uses `concurrently` so `npm run dev` starts both `server` and `client` in one terminal. Changing port scripts here affects how you start the app.
- **`server/src/db.ts`**: Defines the 3 SQLite tables and `CHECK` constraints. If you add a column here, you must also update `seed.ts`, `routes.ts`, and `types.ts` (and recreate `tableflow.db` if the schema changed).
- **`server/src/routes.ts`**: Contains **all** REST endpoints and business algorithms (`findAvailableTablesForSlot`, `intervalsOverlap`, `toMinutes`, analytics). Every frontend action ultimately lands here.
- **`client/vite.config.ts`**: Maps `/api` → `http://localhost:4000`. If the backend port changes from `4000`, this proxy target must match.
- **`client/src/api.ts`**: Centralizes all `fetch()` calls and converts non-2xx JSON `{ error }` responses into thrown JavaScript `Error` objects.
- **`client/src/App.tsx`**: Holds shared state (`tables`, `reservations`, `waitlist`, `analytics`, `selectedDate`, `toasts`) and passes `refreshAll` and `notify` down to child components.

---

## 4. Database Understanding

TableFlow uses **SQLite** via Node.js v24's built-in `node:sqlite` (`DatabaseSync`). On startup, `initSchema()` in `server/src/db.ts` enables:
- `PRAGMA journal_mode = WAL;` (Write-Ahead Logging for safer, faster concurrent reads/writes)
- `PRAGMA foreign_keys = ON;` (enforces foreign key integrity)

### Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    restaurant_tables {
        INTEGER id PK
        TEXT number UK
        TEXT name
        INTEGER capacity "CHECK 1..20"
        TEXT zone
        TEXT status "default available"
        TEXT current_party
        TEXT seated_at
        TEXT updated_at
    }

    reservations {
        INTEGER id PK
        TEXT code UK
        TEXT guest_name
        TEXT guest_phone
        TEXT guest_email
        INTEGER party_size "CHECK 1..20"
        TEXT date "YYYY-MM-DD"
        TEXT time_slot "HH:MM"
        INTEGER duration_minutes "default 90"
        INTEGER table_id FK "ON DELETE SET NULL"
        TEXT zone_preference "default Any"
        TEXT status "default confirmed"
        TEXT notes
        TEXT created_at
    }

    waitlist {
        INTEGER id PK
        TEXT guest_name
        TEXT guest_phone
        INTEGER party_size "CHECK 1..20"
        TEXT zone_preference "default Any"
        INTEGER estimated_wait_mins "default 15"
        TEXT status "default waiting"
        TEXT notes
        TEXT created_at
    }

    restaurant_tables ||--o{ reservations : "assigned to (table_id)"
```

### Table Details

1. **`restaurant_tables`**
   - **Primary Key**: `id` (`INTEGER PRIMARY KEY AUTOINCREMENT`)
   - **Unique Key**: `number` (e.g., `'T1'`, `'B1'`, `'P1'`, `'BAR1'`)
   - **Constraints**: `capacity` must be `1..20` (`CHECK (capacity >= 1 AND capacity <= 20)`).
   - **Columns**: `name`, `zone` (`Main Dining`, `Patio`, `Booth`, `Bar`), `status` (`available`, `reserved`, `occupied`, `cleaning`), `current_party` (nullable display string like `'Aarav Mehta (2)'`), `seated_at`, `updated_at`.

2. **`reservations`**
   - **Primary Key**: `id`
   - **Unique Key**: `code` (e.g., `'TF-1042'`)
   - **Foreign Key**: `table_id` references `restaurant_tables(id) ON DELETE SET NULL` (if a table is deleted, historical reservations are kept with `table_id = NULL`).
   - **Constraints**: `party_size` must be `1..20`.
   - **Columns**: `guest_name`, `guest_phone`, `guest_email`, `date` (`YYYY-MM-DD`), `time_slot` (`HH:MM`), `duration_minutes` (default `90`), `zone_preference`, `status` (`confirmed`, `seated`, `completed`, `cancelled`, `no_show`), `notes`, `created_at`.

3. **`waitlist`**
   - **Primary Key**: `id`
   - **Relationship**: Standalone queue table (no foreign key; when seated, `POST /api/waitlist/:id/seat` sets `waitlist.status = 'seated'` and updates the chosen `restaurant_tables` row to `occupied`).
   - **Constraints**: `party_size` must be `1..20`.

### Seed Data (`server/src/seed.ts`)
`seedIfEmpty(false)` runs on server startup. If `restaurant_tables` is empty (or when `POST /api/demo/reset` calls `seedIfEmpty(true)`), it clears all 3 tables and inserts:
- **13 tables**: `T1`–`T5` (Main Dining: capacities 2, 4, 4, 6, 8), `B1`–`B3` (Booth: 4, 4, 6), `P1`–`P3` (Patio: 2, 4, 4), `BAR1`–`BAR2` (Bar: 2, 2).
- **6 reservations for today (`getTodayDate()`)**: `TF-1040` (completed), `TF-1041` (seated at `T1`), `TF-1042` (confirmed at `T3` for `19:00`), `TF-1043` (confirmed at `B3` for `19:30`), `TF-1044` (confirmed at `P1` for `20:00`), `TF-1045` (confirmed at `T2` for `20:30`).
- **2 waiting parties**: `Devika Menon` (2 guests, Patio, 10 min) and `Karan Malhotra` (4 guests, Booth, 20 min).

---

## 5. Backend Explanation

### Server Startup (`server/src/index.ts`)
1. Calls `initSchema()` to create tables if they do not exist.
2. Calls `seedIfEmpty(false)` to populate demo data on an empty database.
3. Creates an Express app (`const app = express()`), attaches `cors()` and `express.json()` middleware, mounts `router` at `/api`, and listens on `PORT` (`4000` by default).

### Complete API Reference (`server/src/routes.ts`)

| Method | Endpoint | Purpose | Success Status | Error Statuses |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Health check | `200` | — |
| `POST` | `/api/demo/reset` | Reset DB to fresh seed data | `200` | — |
| `GET` | `/api/tables` | List all tables ordered by zone & number | `200` | — |
| `POST` | `/api/tables` | Create a new table | `201` | `400` (invalid input), `409` (duplicate number), `500` |
| `PATCH` | `/api/tables/:id/status` | Update table status & `currentParty` | `200` | `400` (invalid status), `404` (not found) |
| `DELETE` | `/api/tables/:id` | Delete a table | `200` | `404` (not found) |
| `GET` | `/api/availability` | Check all 16 time slots for date/party/zone | `200` | — |
| `GET` | `/api/reservations` | List reservations (filter `date`, `status`, `q`) | `200` | — |
| `GET` | `/api/reservations/lookup/:code` | Look up reservation by `TF-XXXX` code | `200` | `404` (not found) |
| `POST` | `/api/reservations` | Create reservation with best-fit & conflict check | `201` | `400` (validation), `409` (no table / conflict) |
| `PATCH` | `/api/reservations/:id/status` | Update reservation status & sync table | `200` | `400` (invalid status), `404` (not found) |
| `GET` | `/api/waitlist` | List active (`waiting`) parties | `200` | — |
| `POST` | `/api/waitlist` | Add walk-in party to waitlist | `201` | `400` (validation) |
| `POST` | `/api/waitlist/:id/seat` | Seat walk-in at best available table | `200` | `404` (not found), `409` (no available table fits) |
| `PATCH` | `/api/waitlist/:id/cancel` | Cancel/remove waitlist entry | `200` | `404` (not found) |
| `GET` | `/api/analytics` | Compute live KPIs & zone breakdown | `200` | — |

#### Example: `POST /api/reservations`
- **Input JSON**:
  ```json
  {
    "guestName": "Test Diner",
    "guestPhone": "9988776655",
    "partySize": 2,
    "date": "2026-12-11",
    "timeSlot": "12:00",
    "zonePreference": "Any",
    "notes": "Window"
  }
  ```
- **Processing Steps**:
  1. Validates `guestName` (≥ 2 chars), `guestPhone` (≥ 6 chars), `partySize` (integer `1–20`), `date` (`YYYY-MM-DD`), `timeSlot` (`HH:MM`).
  2. Calls `findAvailableTablesForSlot(date, timeSlot, size, zonePreference, 90)`.
  3. Picks `availableTables[0]` (smallest fitting table) or returns `409 Conflict` if none available.
  4. Generates a unique `TF-XXXX` code.
  5. Inserts into `reservations` with `status = 'confirmed'`.
  6. If `date === getTodayDate()` and the assigned table is currently `available`, sets that table's status to `reserved`.
- **Output JSON (`201 Created`)**: Returns the created reservation object including `code`, `tableId`, `tableNumber`, and `tableZone`.

---

## 6. Important Business Logic and Algorithms

### A. Smart Table Allocation (Best-Fit Algorithm)
**Goal**: Seat a party at the **smallest table that fits** so large tables stay free for large groups.

In `findAvailableTablesForSlot()`:
1. SQL queries `SELECT * FROM restaurant_tables WHERE capacity >= ? ORDER BY capacity ASC, id ASC`.
2. If `zonePreference !== 'Any'`, filters to matching `zone`.
3. Removes any table with an overlapping active reservation.
4. Returns the sorted list; `POST /api/reservations` picks `availableTables[0]`.

**Example**: For `partySize = 2` and `zonePreference = 'Any'` at `12:00`, candidate capacities are ordered `2, 2, 2, 2, 4, 4, ...`. The algorithm picks a 2-top (e.g., `T1` or `BAR1`) instead of wasting the 8-top `T5`.

```mermaid
flowchart TD
    A["Input: date, timeSlot, partySize, zonePreference"] --> B["SQL: SELECT * FROM restaurant_tables WHERE capacity >= partySize ORDER BY capacity ASC, id ASC"]
    B --> C{"zonePreference != 'Any'?"}
    C -- Yes --> D["Filter tables where table.zone == zonePreference"]
    C -- No --> E["Keep all matching tables"]
    D --> F["Check each table for overlapping 'confirmed'/'seated' reservations"]
    E --> F
    F --> G{"Any non-conflicting tables left?"}
    G -- No --> H["Return empty list -> HTTP 409 Conflict"]
    G -- Yes --> I["Pick availableTables[0] (smallest sufficient capacity)"]
```

### B. Reservation Time-Overlap Detection (90-Minute Window)
**Goal**: Prevent double-booking a table during an active dining window (`durationMinutes = 90` by default).

`toMinutes("19:00")` converts `"19:00"` → `19 * 60 + 0 = 1140`.
`intervalsOverlap(startA, durA, startB, durB)` returns:
```ts
startA < startB + durB && startB < startA + durA
```
**Real Example**:
- Table `B3` (Booth, capacity 6) is booked by **Neha Kapoor** at `19:30` (`1170` to `1260`).
- Someone tries to book a `Booth` for `5` guests at `20:00` (`1200` to `1290`):
  - `1200 < 1260` (true) AND `1170 < 1290` (true) → **Overlap!** `B3` is excluded.
- Someone books `B3` at `21:00` (`1260` to `1350`):
  - `1260 < 1260` is **false** → **No overlap!** Back-to-back seating at `21:00` is allowed.

```mermaid
flowchart LR
    S["Target Slot: startA, durA (90m)"] --> Q["Fetch date's 'confirmed'/'seated' reservations"]
    Q --> C{"Same table_id?"}
    C -- No --> OK["No conflict on this reservation"]
    C -- Yes --> O{"startA < startB + durB AND startB < startA + durA?"}
    O -- Yes --> X["CONFLICT: Exclude table"]
    O -- No --> OK
```

### C. Availability Checking (`GET /api/availability`)
Loops through all 16 fixed `TIME_SLOTS` (`11:30`–`14:00` and `17:30`–`22:00` in 30-minute steps) and runs `findAvailableTablesForSlot()` for each slot, returning `{ timeSlot, isAvailable, availableCount, bestTable }`.

### D. Table Capacity Validation
Enforced in 3 places:
1. **SQLite `CHECK` constraints**: `capacity >= 1 AND capacity <= 20` and `party_size >= 1 AND party_size <= 20`.
2. **Express input validation**: Rejects non-integers or out-of-range values with `HTTP 400`.
3. **Allocation queries**: `WHERE capacity >= ?` ensures a party of `20` (when max table capacity is `8`) finds 0 tables and returns `HTTP 409`.

### E. Walk-in Waitlist Seating (`POST /api/waitlist/:id/seat`)
Note a subtle difference between **Reservations** and **Walk-in Waitlist**:
- Reservations check **future/scheduled time-slot overlaps**.
- Walk-in waitlist seating is **immediate**, so it queries `restaurant_tables WHERE status = 'available' AND capacity >= ? ORDER BY capacity ASC, id ASC`.
- If `zonePreference !== 'Any'`, it tries `candidates.find((t) => t.zone === zonePref)` first, and **falls back** to `candidates[0]` if no table in the preferred zone is currently `available`.

```mermaid
flowchart TD
    W["Waitlist Entry (partySize, zonePreference)"] --> Q["SQL: available tables with capacity >= partySize ORDER BY capacity ASC"]
    Q --> Z{"zonePreference != 'Any'?"}
    Z -- Yes --> Z1["Find first candidate in preferred zone; fallback to candidates[0]"]
    Z -- No --> Z2["Pick candidates[0]"]
    Z1 --> F{"Target table found?"}
    Z2 --> F
    F -- No --> E["Return HTTP 409: Free up or clean a table first"]
    F -- Yes --> U["UPDATE waitlist SET status='seated'; UPDATE table SET status='occupied'"]
```

### F. Reservation & Table Status Lifecycles

```mermaid
stateDiagram-v2
    [*] --> confirmed : POST /api/reservations
    confirmed --> seated : Host clicks Seat
    confirmed --> cancelled : Cancel
    confirmed --> no_show : No-Show
    seated --> completed : Complete & Bus
```

```mermaid
stateDiagram-v2
    [*] --> available
    available --> reserved : Today's reservation created
    available --> occupied : Seat Walk-in / Seat from Waitlist
    reserved --> occupied : Seat Party / Reservation seated
    reserved --> available : Release / Cancelled / No-Show
    occupied --> cleaning : Bus & Clean / Reservation completed
    occupied --> available : Free
    cleaning --> available : Mark Ready
```

### G. Dashboard KPI Calculation (`GET /api/analytics`)
- `occupancyRate` = `Math.round((occupiedTables / totalTables) * 100)`
- `occupiedCapacity` = sum of `capacity` for `occupied` tables (e.g., `12/52 seats active`)
- `totalCoversBooked` = sum of `party_size` for today's reservations excluding `cancelled` and `no_show`
- `avgWaitMins` = rounded average of `estimated_wait_mins` across `waiting` entries
- `zoneBreakdown` = per-zone `{ total, occupied, available, occupancyPct }` for `Main Dining`, `Patio`, `Booth`, `Bar`.

---

## 7. Frontend Explanation

### How React Starts & Connects Components
1. `client/index.html` loads `/src/main.tsx`.
2. `main.tsx` mounts `<App />` into `<div id="root">`.
3. `App.tsx` manages top-level state (`mode`: `'host' | 'guest'`, `hostTab`: `'floor' | 'reservations' | 'waitlist'`, `selectedDate`, `tables`, `reservations`, `waitlist`, `analytics`, `toasts`).
4. On mount (and whenever `selectedDate` changes), `useEffect` calls `refreshAll()`, which runs 4 API calls in parallel via `Promise.all([...])`.

```mermaid
flowchart TD
    M["main.tsx"] --> A["App.tsx (State, KPIs, Zone Load, Toasts)"]
    A -->|"mode === 'host' & tab === 'floor'"| FP["FloorPlan.tsx"]
    A -->|"mode === 'host' & tab === 'reservations'"| RP["ReservationsPanel.tsx"]
    A -->|"mode === 'host' & tab === 'waitlist'"| WP["WaitlistPanel.tsx"]
    A -->|"mode === 'guest'"| GP["GuestPortal.tsx"]
    FP & RP & WP & GP -->|"calls"| API["client/src/api.ts (fetch)"]
```

### Component Summary
- **`FloorPlan.tsx`**: Renders zone & status filter pills, table cards with color-coded borders (`emerald`, `amber`, `rose`, `sky`), quick action buttons, a **Seat Walk-in** modal, and an **Add Table** modal.
- **`ReservationsPanel.tsx`**: Renders live search (`guestName`, `code`, `guestPhone`), date & status filters, reservation rows with `Seat` / `No-Show` / `Cancel` / `Complete & Bus` buttons, and a **New Reservation** modal that dynamically fetches `/api/availability`.
- **`WaitlistPanel.tsx`**: Left column has the **Add Walk-in to Waitlist** form; right column lists `#1, #2...` queued parties with **Seat Best Table** and remove (`X`) buttons.
- **`GuestPortal.tsx`**: Left column is a 3-step self-booking card (Date/Size/Zone → Available Slots with `"N left"` counts → Guest Details → `TF-XXXX` confirmation screen). Right column is **Manage Booking** (lookup by code + Cancel button).

---

## 8. Complete User Workflows

| Workflow | User Action | Frontend | API Call | Backend & DB Change | UI Update |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **A. Host creates reservation** | Click `New Reservation`, fill form, submit | `ReservationsPanel` | `POST /api/reservations` | Validates, finds best-fit table, inserts `reservations`, marks today's table `reserved` | Modal closes, toast shown, `refreshAll()` updates list & KPIs |
| **B. Best-fit table selection** | Select party size & slot | `ReservationsPanel` / `GuestPortal` | `GET /api/availability` | `ORDER BY capacity ASC` + overlap filter picks smallest free table | Slots show `"N left"` or `"Full"` |
| **C. Prevent double booking** | Book when all fitting tables are taken | `ReservationsPanel` / `GuestPortal` | `POST /api/reservations` | `findAvailableTablesForSlot` returns `[]` → `HTTP 409` | Red error toast displays conflict message |
| **D. Guest books via Portal** | Pick slot, enter details, submit | `GuestPortal` | `POST /api/reservations` | Inserts reservation + generates `TF-XXXX` | Shows confirmation card with booking code & table |
| **E. Walk-in joins waitlist** | Fill walk-in form, click `Add to Queue` | `WaitlistPanel` | `POST /api/waitlist` | Inserts `waitlist` row (`estimated_wait_mins = (queueCount + 1) * 10`) | Queue & `Active Waitlist` KPI increment |
| **F. Host seats waitlisted guest** | Click `Seat Best Table` | `WaitlistPanel` | `POST /api/waitlist/:id/seat` | Marks waitlist `seated`, sets best available table `occupied` | Entry leaves queue, table turns `Occupied`, KPIs update |
| **G. Guest arrives → Seated** | Click `Seat` on reservation | `ReservationsPanel` | `PATCH /api/reservations/:id/status` | Sets reservation `seated` & table `occupied` | Badge becomes `seated`, button becomes `Complete & Bus` |
| **H. Dining complete → Cleaning** | Click `Complete & Bus` | `ReservationsPanel` | `PATCH /api/reservations/:id/status` | Sets reservation `completed` & table `cleaning` | Table turns blue `Cleaning` on Floor Plan |
| **I. Staff marks table ready** | Click `Mark Ready` on cleaning table | `FloorPlan` | `PATCH /api/tables/:id/status` | Sets table `available`, `current_party = NULL` | Table turns green `Available`, KPI increases |
| **J. Cancelled / No-Show** | Click `Cancel` or `No-Show` | `ReservationsPanel` / `GuestPortal` | `PATCH /api/reservations/:id/status` | Sets status & resets table to `available` if it was `reserved` for that guest | Reservation badge updates, table freed |

---

## 9. Visual Application Guide (Screens & Buttons)

1. **Top Header (`App.tsx`)**: Mode toggle (`Host Console` / `Guest Booking Portal`), live clock, Refresh icon (`refreshAll()`), **Reset Demo** (`POST /api/demo/reset`).
2. **KPI Strip & Zone Load Bar (`App.tsx`)**: Powered by `GET /api/analytics`. Displays `Available Tables`, `Floor Occupancy`, `Upcoming Bookings`, `Active Waitlist`, and 4 zone progress bars.
3. **Floor Plan Tab (`FloorPlan.tsx`)**: Zone/Status filters, `+ Add Table` (`POST /api/tables`), `Seat Walk-in` (`PATCH /api/tables/:id/status`), `Seat Party`, `Release`, `Bus / Clean`, `Free`, `Mark Ready`, and Trash icon (`DELETE /api/tables/:id`).
4. **Reservations Tab (`ReservationsPanel.tsx`)**: Search box, date picker, status dropdown, `+ New Reservation`, `Seat`, `No-Show`, `Cancel`, `Complete & Bus`.
5. **Walk-in Waitlist Tab (`WaitlistPanel.tsx`)**: `Add to Queue` (`POST /api/waitlist`), `Seat Best Table` (`POST /api/waitlist/:id/seat`), Remove `X` (`PATCH /api/waitlist/:id/cancel`).
6. **Guest Booking Portal (`GuestPortal.tsx`)**: Slot buttons, `Confirm Reservation` (`POST /api/reservations`), `Book Another Table`, `Find` (`GET /api/reservations/lookup/:code`), `Cancel Reservation` (`PATCH /api/reservations/:id/status`).

---

## 10. Java Developer Comparison

| TableFlow Technology | Java / Spring Boot Equivalent | Key Difference |
| :--- | :--- | :--- |
| **React** | Thymeleaf / JSP (server-rendered) or Angular/React SPA | React renders in the browser using Virtual DOM and state, not server-generated HTML |
| **Express.js (`router`)** | Spring Boot `@RestController` | Express uses explicit `router.get('/path', handler)` callbacks instead of annotations |
| **TypeScript `interface`** | Java `class` / `record` / `interface` | TypeScript types exist only at compile time (erased when compiled to JS) |
| **Express Middleware (`cors()`, `express.json()`)** | Spring `Filter` / `HandlerInterceptor` | Middleware runs sequentially before route handlers |
| **SQLite (`node:sqlite`)** | H2 / PostgreSQL / MySQL | SQLite is an embedded single-file DB with no separate server process |
| **Raw SQL (`db.prepare(...).all()`)** | `JdbcTemplate` (closest!) or Spring Data JPA | No ORM/Hibernate here—direct parameterized SQL queries |
| **npm (`package.json`)** | Maven (`pom.xml`) / Gradle (`build.gradle`) | Manages dependencies and build/dev scripts |

### Code Comparison: REST Endpoint
**TableFlow (Express + TypeScript)**:
```ts
router.get('/tables', (_req: Request, res: Response) => {
  const rows = db.prepare('SELECT * FROM restaurant_tables ORDER BY zone ASC, number ASC').all();
  res.json(rows.map(mapTable));
});
```
**Java (Spring Boot + JdbcTemplate)**:
```java
@GetMapping("/api/tables")
public List<RestaurantTable> getTables() {
    return jdbcTemplate.query("SELECT * FROM restaurant_tables ORDER BY zone ASC, number ASC", tableRowMapper);
}
```

### Synchronous vs. Asynchronous Programming
- **In the Backend (`server/src/routes.ts`)**: `node:sqlite`'s `DatabaseSync` executes SQL **synchronously** (similar to standard JDBC calls in Java).
- **In the Frontend (`client/src/api.ts`)**: Network calls (`fetch`) are **asynchronous** using `async/await` and `Promise<T>` (similar to Java's `CompletableFuture`), so the browser UI never freezes while waiting for the server.

---

## 11. Important Technical Concepts Used in This Project

- **`const` and `let`**: `const` is like Java `final` (reference cannot be reassigned); `let` allows reassignment.
- **Arrow Functions**: `(t) => t.zone === zone` is similar to Java lambdas `t -> t.getZone().equals(zone)`.
- **`map`, `filter`, `find`**: Equivalent to Java Streams: `.map(...)`, `.filter(...)`, `.filter(...).findFirst()`.
- **`interface` & `type`**: Define JSON shapes (e.g., `Reservation`, `TableStatus` union `'available' | 'reserved' | 'occupied' | 'cleaning'`).
- **`async` / `await` & `Promise`**: `await api.getTables()` pauses the async function until the HTTP response arrives, without blocking the UI thread.
- **`try / catch`**: Catches thrown errors in API calls and displays them via `notify(err.message, 'error')`.
- **HTTP Status Codes Used**: `200` (OK), `201` (Created), `400` (Bad Request / validation error), `404` (Not Found), `409` (Conflict — duplicate table, capacity exceeded, or time overlap), `500` (Server Error).
- **React State (`useState`) & Props**: State is component memory (`const [tables, setTables] = useState([])`). Updating it triggers a UI re-render. Props pass data/callbacks from parent (`App`) to child (`FloorPlan`).
- **SQL `LEFT JOIN`**: Used in `GET /api/reservations` to attach `table_number` and `table_zone` from `restaurant_tables` onto each reservation row.

---

## 12. Testing and Error Handling

### How to Start the Project
```bash
npm install
npm --prefix server install
npm --prefix client install
npm run dev
```
Open `http://localhost:5173/`.

### Tests Actually Executed & Verified
1. **Production Build (`npm run build`)**: Passed with 0 errors (`server` `tsc` and `client` `tsc -b && vite build`).
2. **Chrome Browser UI QA (`http://localhost:5173/`)**:
   - Floor Plan: Zone filter (`Patio`/`All`), Seat Walk-in (`T2`), Bus/Clean, Mark Ready, live KPI & Zone Load updates.
   - Reservations: Search `TF-1042`, Seat party (`T3`), New Reservation modal (`TF-1801`).
   - Waitlist: Add `"Walkin UI"` and `Seat Best Table` (assigned to `BAR1`).
   - Guest Portal: Book table (`TF-2527`), Lookup, Cancel Reservation.
   - Reset Demo: Restored clean seeded state.
3. **API Conflict & Capacity Tests (`http://localhost:4000/api`)**:
   - Invalid reservation input → `HTTP 400`.
   - `partySize = 20` (max table `8`) → `HTTP 409`.
   - Overlapping `Booth` booking for `5` guests at `19:30` → `HTTP 409`.

### Recommended Additional Tests (Not Yet Automated)
- Unit tests (e.g., Vitest/Jest) for `intervalsOverlap()` and `findAvailableTablesForSlot()`.
- Concurrent booking race-condition stress test.

---

## 13. Technical Decisions (Why This Stack for 90 Minutes?)

- **React + Vite**: Instant HMR, component isolation, and `/api` dev proxy with zero CORS headaches.
- **Node.js + Express**: Node.js v24 was already installed (Python was not), and Express requires minimal setup for 16 REST endpoints.
- **TypeScript**: Shared mental model between frontend `types.ts` and backend `types.ts` prevented payload mismatch bugs.
- **SQLite (`node:sqlite`)**: Built into Node.js v24—no PostgreSQL/Docker installation and no C++ native build tools needed on Windows.
- **Tailwind CSS v4**: Fast, consistent dark-mode styling directly in JSX without managing separate CSS files.

---

## 14. Limitations and Future Improvements

Inspecting the actual code reveals these current limitations:
1. **No Authentication / RBAC**: Anyone can switch between **Host Console** and **Guest Booking Portal** in the header. Production needs staff login + separate public guest route.
2. **Fixed Time Slots & Duration**: `TIME_SLOTS` is hardcoded (`11:30`–`14:00`, `17:30`–`22:00`) and `durationMinutes` defaults to `90`.
3. **No DB Transaction Wrapper on Multi-Step Writes**: `POST /api/waitlist/:id/seat` and `PATCH /api/reservations/:id/status` run two sequential `db.prepare(...).run(...)` statements without `BEGIN TRANSACTION ... COMMIT`. Wrapping them in a transaction prevents partial updates under concurrency.
4. **No Table Merging**: Cannot combine two adjacent 4-tops into an 8-top for large parties.
5. **No External SMS/Email**: Confirmation codes and waitlist updates are shown in-app only.
6. **Minor Accessibility Notices**: Chrome DevTools noted missing `id`/`name` or `for` attributes on some modal form fields.

---

## 15. Interview and Judge Preparation

### 2-Minute Project Explanation
> "TableFlow solves restaurant double-bookings, wasted table capacity, and messy walk-in queues by combining a **Host Console** and a **Guest Booking Portal** on one real-time SQLite-backed system. When a guest or host books a table, our backend checks a 90-minute overlap window and uses a best-fit algorithm to assign the smallest sufficient table. Hosts get a live floor plan across 4 zones, instant status transitions that keep reservations and tables in sync, and a 1-click **Seat Best Table** waitlist queue."

### 5-Minute Technical Explanation
Walk through: (1) Architecture (`React + Vite` → `/api` proxy → `Express` → `node:sqlite` WAL mode), (2) Schema (`restaurant_tables`, `reservations` with `ON DELETE SET NULL`, `waitlist`), (3) Best-fit + `intervalsOverlap()` algorithm in `routes.ts`, (4) Status synchronization in `PATCH /api/reservations/:id/status`, and (5) Verification (`npm run build`, Chrome E2E QA, and `HTTP 409` conflict/capacity checks).

### 20 Project Interview Questions & Answers
1. **What problem does TableFlow solve?** Eliminates double-bookings, poor table-size matching, out-of-sync floor status, and unstructured walk-in queues.
2. **Who are the two main users?** Restaurant hosts/managers (Host Console) and diners (Guest Booking Portal).
3. **How does TableFlow prevent double-bookings?** `intervalsOverlap()` checks if a requested 90-minute window intersects any `confirmed` or `seated` reservation on the same table and date.
4. **How does best-fit table allocation work?** Queries `capacity >= partySize ORDER BY capacity ASC, id ASC`, filters by zone and overlaps, and picks index `0`.
5. **Why `node:sqlite` instead of PostgreSQL?** Built into Node v24—zero setup, zero native C++ build tools, and real SQL constraints.
6. **What happens when a host clicks `Seat` on a reservation?** Reservation becomes `seated` and its linked table becomes `occupied` with `current_party` and `seated_at`.
7. **What happens when a reservation is `completed`?** Reservation becomes `completed` and the table becomes `cleaning` (not immediately `available`) so staff can bus it first.
8. **How does `cancelled` or `no_show` affect the table?** If the table is currently `reserved` for that guest, it resets to `available`.
9. **How does the waitlist assign tables?** Queries `status = 'available' AND capacity >= partySize ORDER BY capacity ASC`, preferring the guest's zone with a fallback to the smallest available table.
10. **What if a party of 20 tries to book?** Max table capacity is 8, so `findAvailableTablesForSlot` returns `[]` and the API returns `HTTP 409`.
11. **How are booking codes generated?** `TF-` + 4 random digits (`1000–9999`), checked in a `while` loop for uniqueness.
12. **How does the Guest Portal check slot availability?** Calls `GET /api/availability?date=...&partySize=...&zone=...` which evaluates all 16 `TIME_SLOTS`.
13. **What happens if a preferred zone is full?** `POST /api/reservations` checks `'Any'` zone and returns `HTTP 409` telling the user how many options exist in other zones.
14. **How are KPIs computed?** `GET /api/analytics` aggregates table statuses, seat capacities, booked covers, active waitlist average wait, and per-zone occupancy %.
15. **How does the frontend avoid CORS issues in dev?** Vite's `server.proxy` forwards `/api` to `http://localhost:4000`.
16. **How is state kept fresh across tabs?** Every mutation calls `onRefresh()` in `App.tsx`, which re-fetches tables, reservations, waitlist, and analytics in parallel.
17. **What happens if a table is deleted?** `ON DELETE SET NULL` preserves past reservations while setting `table_id = NULL`.
18. **How does `Reset Demo` work?** Calls `POST /api/demo/reset` → `seedIfEmpty(true)` wipes and re-inserts the 13 tables, 6 reservations, and 2 waitlist entries.
19. **What validation exists on inputs?** Backend checks string lengths, integer bounds (`1–20`), date/time regexes, and valid enum values, returning `HTTP 400`.
20. **What is the biggest production gap?** Lack of authentication/RBAC and database transactions around multi-table updates.

### 10 Questions Judges May Ask
1. **How is this different from a static mockup?** Everything is persisted in SQLite (`tableflow.db`) with real conflict detection and live state sync.
2. **Can two guests book back-to-back at 18:00 and 19:30?** Yes, `1170 < 1080 + 90` is false, so back-to-back 90-minute slots are allowed.
3. **Why show `cleaning` as a separate status?** In real restaurants, a finished table isn't immediately ready for the next guest until bussed.
4. **What if a walk-in's preferred zone has no free table?** The waitlist falls back to the best available table in another zone so they aren't stuck unnecessarily.
5. **Can guests cancel their own booking?** Yes, via **Manage Booking** using their `TF-XXXX` code.
6. **How do you handle invalid inputs?** Server returns `HTTP 400` and the UI displays an error toast.
7. **How fast is it to reset for a new demo?** One click on **Reset Demo** in the header restores clean shift data.
8. **Did you actually test the UI in a browser?** Yes, all workflows were verified in Chrome (`http://localhost:5173/`) with 0 React/JS runtime errors.
9. **How would you scale this to multiple restaurant locations?** Add a `restaurant_id` column, migrate to PostgreSQL, and add authentication/RBAC.
10. **What would you add next with more time?** Table merging for large parties, SMS/WhatsApp notifications, and automated unit tests.

### 10 Architecture Questions
1. **Why SPA + REST instead of SSR?** Clear separation of concerns and instant tab/filter responsiveness for a busy host stand.
2. **Why `Promise.all` in `refreshAll()`?** Fetches 4 endpoints concurrently instead of sequentially.
3. **Why keep `types.ts` in both `client/` and `server/`?** Keeps each workspace independently buildable (`tsc`) in a simple monorepo without extra build tooling.
4. **Why `WAL` mode in SQLite?** Improves read/write concurrency and reliability.
5. **Why `api.ts` wrapper instead of raw `fetch` in components?** Centralizes JSON parsing and error throwing.
6. **Why `tsx watch` in dev and `tsc` for prod?** `tsx` runs TypeScript directly with fast reload; `tsc` verifies strict types and emits clean JS in `dist/`.
7. **How are errors surfaced to users?** Backend returns `{ error: "..." }`; `api.ts` throws `Error(data.error)`; components call `onNotify(err.message, 'error')`.
8. **Why store `date` as `YYYY-MM-DD` and `time_slot` as `HH:MM`?** Matches HTML `<input type="date">` directly and avoids timezone drift for local restaurant shifts.
9. **Why is `App.tsx` the state owner?** Tables, reservations, waitlist, and KPIs all depend on each other; lifting state to `App.tsx` keeps them synchronized.
10. **What if `tableflow.db` is deleted?** `initSchema()` and `seedIfEmpty(false)` automatically recreate and re-seed it on next server start.

### 5 Algorithm & Database Questions
1. **Why `ORDER BY capacity ASC, id ASC`?** Guarantees deterministic best-fit (smallest sufficient table) with a stable tie-breaker.
2. **What is the time complexity of `findAvailableTablesForSlot()`?** $O(T \times R)$ where $T$ is matching tables and $R$ is active reservations for that date—sub-millisecond for restaurant scale.
3. **Why `ON DELETE SET NULL` instead of `CASCADE`?** Deleting a table shouldn't erase historical reservation records.
4. **Why `CHECK` constraints in SQLite?** Enforces data integrity even if another script writes directly to the DB.
5. **Why does waitlist seating check `status = 'available'` while reservations check time intervals?** Walk-ins are seated *now* (physical floor state matters), whereas reservations are scheduled for *future* time slots.

---

## 16. Final Learning Roadmap (Java Developer Study Order)

| Step | Files to Open | What to Understand | You Should Be Able to Explain |
| :--- | :--- | :--- | :--- |
| **1. Project Entry & Config** | `package.json`, `client/vite.config.ts`, `server/src/index.ts` | How `npm run dev` starts both servers and how `/api` proxy works | How browser requests reach Express on port `4000` |
| **2. Data Model & Seed** | `server/src/db.ts`, `server/src/seed.ts`, `server/src/types.ts` | The 3 SQLite tables, foreign key, `CHECK` constraints, and initial data | Every table, column, and relationship in the ER diagram |
| **3. Backend Logic & APIs** | `server/src/routes.ts` | `toMinutes`, `intervalsOverlap`, `findAvailableTablesForSlot`, and REST endpoints | How best-fit, conflict detection (`409`), and status sync work |
| **4. Frontend API & State** | `client/src/types.ts`, `client/src/api.ts`, `client/src/App.tsx` | `fetch` + `async/await`, `useState`, `useEffect`, `refreshAll()`, and toasts | How clicking a button updates backend DB and refreshes all KPIs |
| **5. UI Components** | `FloorPlan.tsx`, `ReservationsPanel.tsx`, `WaitlistPanel.tsx`, `GuestPortal.tsx` | Props, forms, filters, modals, and conditional rendering | Every user workflow from UI click to SQLite update |
