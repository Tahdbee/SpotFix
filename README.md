# SpotFix

SpotFix is a web application. The `frontend/` directory contains the Next.js app, and `backend/` contains the Prisma 8 and PostgreSQL setup.

## Prerequisites

- Docker Desktop
- Node.js 22.18+ within the 22.x line, 24.11+ within the 24.x line, or 26+, and npm. The installed Prisma 8 CLI does not support Node.js 20, 23, or 25.

## Run the frontend locally

From the repository root:

```powershell
cd frontend
npm ci
npm run dev
```

Before starting the frontend, create `frontend/.env.local` with the `DATABASE_URL` from `backend/.env` and a private session secret:

```env
DATABASE_URL=<copy the value from backend/.env>
AUTH_SECRET=<paste a newly generated secret>
```

Generate a secret with:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

Keep `.env.local` private; it is ignored by Git. Set `DATABASE_URL` and `AUTH_SECRET` as environment variables in Vercel as well. Do not use a localhost database URL in the Vercel deployment.

Open [http://localhost:3000](http://localhost:3000) or [http://localhost:3000/login](http://localhost:3000/login) to sign in. Login checks active users in the PostgreSQL `users` table and redirects reporters to `/student`, technicians to `/technician`, and unit heads to `/unit-head`. Registration creates active Reporter accounts in that table, hashes passwords, and signs the new account in. Sessions use an HTTP-only signed cookie. The Unit Head account must be provisioned directly in the deployed database; Unit Head-managed technician account creation is planned but not implemented yet. The reporter dashboard shows complaints and status updates belonging to the signed-in reporter; reporters can open each complaint to view its description and status history. The Unit Head portal lists all campus complaints, highlights new or unassigned reports, provides complaint details and lifecycle history, and allows Unit Heads to assign an active technician and priority. Reporters can submit facility complaints from `/student/submit`; submitted records receive a unique ticket number, initial status, and history event. The technician dashboard, technician work updates, and resolution verification/closure actions are not implemented yet.

To deploy the frontend to Vercel, set the project's Root Directory to `frontend`. Use the default Next.js build settings.

## Run the backend database locally

### 1. Start PostgreSQL

On the first run, start the PostgreSQL 16 container:

```powershell
docker run --name spotfix-postgres -e POSTGRES_USER=spotfix_admin -e POSTGRES_PASSWORD=replace-with-local-password -e POSTGRES_DB=spotfix -p 5432:5432 -v spotfix_pgdata:/var/lib/postgresql/data -d postgres:16
```

The named volume keeps database files when the container stops. On later runs, start the existing container instead:

```powershell
docker start spotfix-postgres
```

Before running the Docker command, replace `replace-with-local-password` with a password you choose for local development. Use that same password in `backend/.env`; that file is gitignored and is where your real local database credentials belong. Never commit the real password or reuse local credentials in production.

### 2. Install backend dependencies and configure the connection

From the repository root, install the backend dependencies:

```powershell
cd backend
npm ci
```

On first setup only, create `.env` from the example if it does not already exist:

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

The example connection URL uses the same neutral password placeholder as the Docker command. Replace it in your local `backend/.env` with the password you chose above. If you changed the username, password, database, or host port, update `DATABASE_URL` to match. Do not put real credentials in `.env.example` or overwrite an existing `.env`.

### 3. Apply the database migration

```powershell
npx prisma db migrate
npx prisma db verify
```

The first command applies the checked-in baseline migration to a new local database. The second verifies that the database matches the Prisma contract. Migration status can be checked with:

```powershell
npx prisma migration status
```

## Updating the database schema

Edit `backend/src/prisma/contract.prisma`, then emit the updated contract and create a migration before applying it:

```powershell
npx prisma contract emit
npx prisma migration plan --name describe-your-change
npx prisma db migrate
```

Replace `describe-your-change` with a short name for the schema change. Review the planned migration before applying it.

## Application status

The backend contains the Prisma/PostgreSQL schema and migrations. The frontend supports role-based login and Reporter registration, reporter complaint submission/listing/details, and a Unit Head portal for campus-wide complaint review, priority setting, and technician assignment. Password reset, the technician dashboard, and technician work updates/closure actions are still to be implemented.
