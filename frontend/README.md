# BillSplit Frontend

React + TypeScript + Tailwind CSS frontend for the BillSplit shared-expense and balance-settlement web application.

## Features

- **Authentication:** Login and registration pages with Zod validation, JWT token persistence, route guards, and one-click demo fill in mock mode.
- **Dashboard:** Active group overview, recent expenses with expandable split breakdowns, inline expense entry, live member balances, net callout, and group member invite panel.
- **Groups Interface:** Searchable and filterable group cards, group creation modal, member management, and a tabbed group workspace (`Expenses`, `Balances & Transfers`, `Settlements`, `Members`).
- **Expense Creation & Editing:** Supports Equal Split, By Percentage, and Exact Amount modes using integer minor-unit math to eliminate floating-point rounding drift.
- **Balances & Settlements:** Cross-group KPI summary, minimum-transfer debt simplification, one-click `Settle Up` modal, and full settlement history.
- **Dual-Mode Backend Integration:** Runs locally with a `localStorage`-persisted mock engine by default (`VITE_USE_MOCK_API=true`) and switches cleanly to a live REST + Bearer JWT backend (`VITE_USE_MOCK_API=false`).

## Quick Start

```bash
npm install
npm run dev
```

Demo account (mock mode): `abdullah@example.com` / `Password123!`

## Scripts

- `npm run dev` — Start Vite development server
- `npm run test -- --run` — Run unit and component tests (Vitest + Testing Library)
- `npm run typecheck` — Run strict TypeScript type check
- `npm run build` — Build production bundle

## Backend Integration

See [`docs/API_CONTRACT.md`](../docs/API_CONTRACT.md) for the expected REST endpoints, authentication header, and payload formats.
