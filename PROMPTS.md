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
