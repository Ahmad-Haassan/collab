# BillSplit Backend

Express + TypeScript + SQLite REST API implementing [`docs/API_CONTRACT.md`](../docs/API_CONTRACT.md).

## Quick Start

```bash
cd backend
npm install
npm run dev
```

The server starts on `http://localhost:5000/api` and automatically initializes + seeds `data/billsplit.sqlite` on first run.

Demo user:
- Email: `abdullah@example.com`
- Password: `Password123!`

## Connecting the Frontend

In `frontend/.env`:

```env
VITE_API_BASE_URL=http://localhost:5000/api
VITE_USE_MOCK_API=false
```

## Scripts

- `npm run dev` — Start development server with hot reload (`tsx watch`)
- `npm run test -- --run` — Run Supertest integration tests
- `npm run typecheck` — Run strict TypeScript check
- `npm run build` — Compile production JS into `dist/`
- `npm run seed` — Initialize and seed SQLite database
