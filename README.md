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

Open [http://localhost:3000](http://localhost:3000) or [http://localhost:3000/login](http://localhost:3000/login) for the visual-only login page, or [http://localhost:3000/register](http://localhost:3000/register) for the visual-only registration page. Authentication is not implemented, and these pages are not connected to the backend yet.

To deploy the frontend to Vercel, set the project's Root Directory to `frontend`. Use the default Next.js build settings.

## Run the backend database locally

### 1. Start PostgreSQL

On the first run, start the PostgreSQL 16 container:

```powershell
docker run --name spotfix-postgres -e POSTGRES_USER=spotfix_admin -e POSTGRES_PASSWORD=ISPM_GROUP_3 -e POSTGRES_DB=spotfix -p 5432:5432 -v spotfix_pgdata:/var/lib/postgresql/data -d postgres:16
```

The named volume keeps database files when the container stops. On later runs, start the existing container instead:

```powershell
docker start spotfix-postgres
```

The example credentials are for local development only. Do not reuse them in production.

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

The example connection URL matches the Docker command above. If you changed the username, password, database, or host port, update `DATABASE_URL` in `backend/.env` to match. Do not overwrite an existing `.env`.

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

The frontend has static login and registration screens, but no authentication behavior. The backend currently contains the database/Prisma scaffold, but does not yet have an API server, login endpoints, seed data, or a development start script. The frontend and backend are not connected yet.
