# Church Finance System (Generic MVP)

This repo contains a generic, web-based church finance system to track **incomes/expenses**, **import bank CSVs with suggested classifications**, manage **receipts/reimbursements**, and generate **year-end contribution letters**.

## Prerequisites

- **PostgreSQL** running locally (or remotely).
- Node is bundled **inside this workspace** at `.tools/node/` (so you don’t need a system install).

## Setup

From the repo root:

```bash
export PATH="$PWD/.tools/node/bin:$PATH"
```

### Backend

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env` and set `DATABASE_URL` to your Postgres instance.

Then run migrations and generate Prisma client:

```bash
export PATH="$PWD/../.tools/node/bin:$PATH"
export DATABASE_URL="postgresql://postgres:postgres@localhost:5432/church_finance?schema=public"
npx prisma migrate dev --name init
npx prisma generate
```

Start the backend:

```bash
npm run dev
```

Backend runs on `http://localhost:4000` and exposes APIs under `/api/*`.

### Frontend

In another terminal:

```bash
export PATH="$PWD/.tools/node/bin:$PATH"
cd frontend
npm run dev
```

Frontend runs on `http://localhost:3000`.

If your backend is not on `http://localhost:4000`, set:

```bash
export NEXT_PUBLIC_API_URL="http://localhost:4000"
```

## Key modules (UI)

- `Accounts`, `Categories`, `Funds`, `Transactions`
- `Rules` (pattern-based classification rules for imports)
- `Bank Import` (CSV upload → imports transactions → applies rules → marks as `suggested`)
- `Users` (basic user records; used for receipt submitter)
- `Receipts` + `Receipts Review` (upload proof, approve/reject, create linked expense transaction)
- `Contributors`, `Contributions`, `IRS Letters` (link income txns to donors and generate letters)

