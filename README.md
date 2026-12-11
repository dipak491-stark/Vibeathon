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
- **End-to-End Integration Tests (against live `localhost:4000` & `localhost:5173`)**:
  - Verified `GET /api/health` (`ok`), `GET http://localhost:5173` (HTTP `200`), and seeded 13 tables / 6 reservations / 2 waitlist entries.
  - Verified invalid reservation input returns HTTP `400`.
  - Verified real-time availability check (`GET /api/availability`), reservation creation (`POST /api/reservations` -> `TF-XXXX` + best-fit table), and code lookup (`GET /api/reservations/lookup/:code`).
  - Verified reservation lifecycle (`confirmed` → `seated` → `completed`) updates table statuses (`reserved` → `occupied` → `cleaning`).
  - Verified walk-in waitlist creation and one-click `Seat Best Table` (`POST /api/waitlist/:id/seat`).
  - Verified table creation and deletion (`POST /api/tables`, `DELETE /api/tables/:id`) and `POST /api/demo/reset`.

## Known Limitations
- **Authentication**: Single-workspace demo mode without user login/RBAC (intended for fast host stand & guest portal demonstration).
- **SMS/Email Notifications**: Booking codes and waitlist estimates are displayed in-app rather than sent via external SMS/email providers.
- **Browser Automation**: Automated Chrome DevTools UI click-through timed out waiting for browser remote debugging approval; all API routes, validation, and frontend HTTP serving were verified directly against the live servers.
