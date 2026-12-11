# TableFlow — Restaurant Table Reservations & Seating Management

Built for **Stark Vibe-a-Thon 2026** (90-minute Vibe Coding Competition).

## Problem Statement
**Design a solution to improve restaurant table reservations and seating management.**

Restaurants frequently struggle with double-booked tables during peak hours, poor visibility into real-time table status, inefficient party-to-table size matching, and disorganized walk-in waitlists. **TableFlow** solves this by uniting a **Host Stand & Floor Operations Console** with a **Guest Self-Service Booking Portal** backed by real-time conflict detection and SQLite persistence.

## Solution Overview & Features Implemented
- **Host Console**:
  - **Live KPIs & Zone Utilization**: Track available tables, floor occupancy %, upcoming bookings, total covers, active waitlist, and per-zone occupancy bars (`Main Dining`, `Booth`, `Patio`, `Bar`).
  - **Interactive Floor Plan**: Visual table grid grouped/filtered by zone and status (`Available`, `Reserved`, `Occupied`, `Cleaning`) with one-click transitions (`Seat Walk-in`, `Seat Party`, `Bus / Clean`, `Mark Ready`, `Release`), plus Add/Delete table management.
  - **Smart Reservations Schedule**: Searchable (by name, phone, or `TF-XXXX` code) and filterable by date/status, with New Reservation modal checking live time-slot availability, automatic best-fit table assignment (smallest sufficient capacity), 90-minute overlap conflict prevention, and one-click `Seat`, `Complete & Bus`, `No-Show`, and `Cancel` actions.
  - **Walk-in Waitlist Queue**: Add walk-in parties with automatic wait-time estimation and one-click **Seat Best Table** assignment.
- **Guest Booking Portal**:
  - Real-time slot availability check by date, party size, and seating area preference.
  - Instant reservation confirmation with a unique booking code (`TF-XXXX`) and auto-assigned table.
  - Self-service booking lookup and cancellation by confirmation code.
- **Demo Reset**: One-click **Reset Demo** button in the header to restore clean sample shift data anytime.

## Screenshots

### Host Console — Live KPIs & Interactive Floor Plan
![Host Console Floor Plan](docs/screenshots/host-floor-plan.png)

### Host Console — Reservations Schedule
![Host Console Reservations](docs/screenshots/host-reservations.png)

### Host Console — Walk-in Waitlist Queue
![Host Console Waitlist](docs/screenshots/host-waitlist.png)

### Guest Booking Portal — Self-Service Booking & Lookup
![Guest Booking Portal](docs/screenshots/guest-portal.png)

## Selected Technology Stack
- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS v4 + Lucide Icons
- **Backend**: Node.js v24 + Express + TypeScript (`tsx`)
- **Database**: Built-in `node:sqlite` (zero native C++ build dependencies, persistent local SQLite database at `server/data/tableflow.db`)

## Project Structure
```
Hackathon/
├── client/                 # React + TypeScript + Vite + Tailwind frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── FloorPlan.tsx
│   │   │   ├── GuestPortal.tsx
│   │   │   ├── ReservationsPanel.tsx
│   │   │   └── WaitlistPanel.tsx
│   │   ├── api.ts
│   │   ├── types.ts
│   │   └── App.tsx
│   └── vite.config.ts
├── server/                 # Express + TypeScript + node:sqlite backend
│   └── src/
│       ├── db.ts           # SQLite schema & connection
│       ├── seed.ts         # Realistic restaurant shift seed data
│       ├── routes.ts       # REST API & conflict/best-fit logic
│       ├── types.ts
│       └── index.ts
├── package.json            # Root scripts (dev, build, start)
├── PROMPTS.md              # Log of prompts and decisions
└── README.md               # Documentation & setup guide
```

## Installation & Execution Instructions

### Prerequisites
- **Node.js** v24+ (uses built-in `node:sqlite`)
- **npm** 10+

### Setup & Run (Development)
```bash
npm install
npm --prefix server install
npm --prefix client install
npm run dev
```
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:4000/api/health

### Production Build
```bash
npm run build
```

## Testing Summary
- **Production Build (`npm run build`)**: Passed with 0 TypeScript or Vite bundling errors for both `server` and `client`.
- **Chrome Browser UI QA (`http://localhost:5173/`)**:
  - Verified clean initial load with 13 tables, 4 KPIs, and 4 Zone Load bars with 0 React/JS runtime errors and 0 failed API requests.
  - Verified **Floor Plan**: Zone filtering (`Patio` / `All`), Seat Walk-in (`T2`), Bus/Clean, Mark Ready, and real-time KPI & Zone Load updates.
  - Verified **Reservations**: Search (`TF-1042`), Seat party (`T3` → Occupied), and New Reservation modal with live slot loading (`TF-1801`).
  - Verified **Walk-in Waitlist**: Add walk-in party and 1-click **Seat Best Table** auto-assignment with live KPI updates.
  - Verified **Guest Booking Portal**: Book table with instant `TF-XXXX` confirmation screen, lookup by code, and self-service cancellation.
  - Verified **Reset Demo**: Restores clean seeded shift state across all views.
- **API & Validation Tests (`http://localhost:4000/api`)**:
  - Verified invalid booking input returns `HTTP 400`.
  - Verified table capacity limit (20 guests when max table is 8) returns `HTTP 409`.
  - Verified time-slot overlap conflict (5 guests in `Booth` at `19:30` when `B3` is booked) returns `HTTP 409`.

## Known Limitations
- **Authentication**: Single-workspace demo mode without user login/RBAC (intended for fast host stand & guest portal demonstration).
- **SMS/Email Notifications**: Booking codes and waitlist estimates are displayed in-app rather than sent via external SMS/email providers.
- **Form Accessibility**: Minor Chrome DevTools autofill/label lint issues on modal inputs (no functional impact).


## Developer

Developed by Dipak Narkhede