# BillSplit Backend API Contract

This document defines the REST + Bearer JWT contract expected by the React frontend (`src/api/`).

## Switching Between Mock and Live Backend

Edit `.env`:

```env
VITE_API_BASE_URL=http://localhost:5000/api
VITE_USE_MOCK_API=false
```

All authenticated endpoints receive `Authorization: Bearer <token>`. A `401 Unauthorized` response automatically clears the stored token and redirects the user to `/login`.

## Monetary Units

All monetary fields use integer minor units (`amountMinor`, `totalSpentMinor`, `netMinor`, `userNetBalanceMinor`) where `100` minor units = `1.00` major unit (e.g., `Rs. 1,200` = `120000`).

## Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/auth/register` | Create user account and return `{ token, user }` |
| `POST` | `/auth/login` | Authenticate user and return `{ token, user }` |
| `GET` | `/auth/me` | Return current authenticated `User` |
| `PATCH` | `/auth/me` | Update current user preferences (`defaultCurrency`) |
| `POST` | `/auth/logout` | Optional token invalidation |
| `GET` | `/groups` | List groups the user belongs to |
| `POST` | `/groups` | Create a group with optional initial members |
| `GET` | `/groups/:id` | Fetch single group details and member list |
| `POST` | `/groups/:id/members` | Add a member (`{ name, email }`) |
| `DELETE` | `/groups/:id/members/:userId` | Remove a settled member from the group |
| `GET` | `/groups/:id/balances` | Per-member net balances and simplified debt edges |
| `GET` | `/groups/:id/expenses` | List expenses for one group |
| `POST` | `/groups/:id/expenses` | Create an expense (`EQUAL`, `EXACT`, or `PERCENTAGE`) |
| `GET` | `/expenses` | List all expenses across the user's groups |
| `GET` | `/expenses/:id` | Fetch one expense by ID |
| `PUT` | `/expenses/:id` | Update an existing expense |
| `DELETE` | `/expenses/:id` | Delete an expense |
| `GET` | `/balances/summary` | Dashboard summary (net balance, groups, recent activity, simplified debts) |
| `GET` | `/settlements` | List settlements (supports optional `?groupId=...`) |
| `POST` | `/settlements` | Record a settlement between two group members |
| `DELETE` | `/settlements/:id` | Delete/void a recorded settlement |

## Error Response Format

```json
{
  "message": "Split shares must sum exactly to the expense total.",
  "fieldErrors": {
    "amount": "Amount must be greater than zero."
  }
}
```
