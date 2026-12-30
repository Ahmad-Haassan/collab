# BillSplit — Collaborative Expense Splitter

Shared monorepo for the BillSplit web application.

## Repository Structure

| Folder | Owner | Purpose |
| --- | --- | --- |
| `frontend/` | Abdullah | React 19 + TypeScript + Tailwind CSS web app |
| `backend/` | Ahmad | REST API + authentication + database |
| `docs/` | Shared | API contract (`docs/API_CONTRACT.md`) |

## Running the Frontend Locally

```bash
cd frontend
npm install
npm run dev
```

Demo login (when `VITE_USE_MOCK_API=true` in `frontend/.env`):
- Email: `abdullah@example.com`
- Password: `Password123!`

## Branching Workflow

1. Pull latest `main` before starting new work:
   ```bash
   git checkout main
   git pull origin main
   git checkout -b feat/your-task
   ```
2. Keep frontend work inside `frontend/` and backend work inside `backend/`.
3. Push your branch and open a Pull Request into `main`.
4. Review and merge small PRs in order.

See [`docs/API_CONTRACT.md`](./docs/API_CONTRACT.md) for the agreed REST endpoints and JSON payload schemas.
