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
