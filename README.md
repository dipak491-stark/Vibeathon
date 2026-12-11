# TableFlow — Restaurant Table Reservations & Seating Management

Built for **Stark Vibe-a-Thon 2026** (90-minute Vibe Coding Competition).

## Problem Statement
**Design a solution to improve restaurant table reservations and seating management.**

Restaurants frequently struggle with double-booked tables during peak hours, poor visibility into real-time table status, inefficient party-to-table size matching, and disorganized walk-in waitlists. **TableFlow** solves this by uniting a **Host Stand & Floor Operations Console** with a **Guest Self-Service Booking Portal** backed by real-time conflict detection and SQLite persistence.

## Solution Overview
- **Host Console**:
  - **Live KPIs & Zone Utilization**: Track available tables, seated covers, upcoming reservations, active waitlist, and occupancy by zone.
  - **Interactive Floor Plan**: Visual table layout grouped by zone (`Main Dining`, `Patio`, `Booth`, `Bar`) with live statuses (`Available`, `Reserved`, `Occupied`, `Cleaning`) and one-click state transitions.
  - **Smart Reservations Schedule**: Searchable, filterable reservation list with best-fit table assignment, time-slot conflict prevention (90-minute dining window), check-in, completion, cancellation, and no-show tracking.
  - **Walk-in Waitlist Queue**: Add walk-in parties with estimated wait times and seat them directly onto an available best-fit table in one click.
- **Guest Booking Portal**:
  - Real-time slot availability check by date, party size, and zone preference.
  - Instant reservation confirmation with a unique booking code (e.g., `TF-XXXX`).
  - Self-service reservation lookup and cancellation by booking code.

## Selected Technology Stack
- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS + Lucide Icons
- **Backend**: Node.js v24 + Express + TypeScript (`tsx`)
- **Database**: Built-in `node:sqlite` (zero native build dependencies, persistent local SQLite database)

## Installation & Execution Instructions
*(Will be finalized and verified after build & testing)*

```bash
npm install
npm run dev
```

## Testing Summary
*(To be updated during Phase 4 QA testing)*

## Known Limitations
*(To be updated upon completion)*
