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
BLOB_READ_WRITE_TOKEN=<copy the token from your private Vercel Blob store>
```

Generate a secret with:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

Keep `.env.local` private; it is ignored by Git. Set `DATABASE_URL` and `AUTH_SECRET` as environment variables in Vercel as well. Do not use a localhost database URL in the Vercel deployment.

Open [http://localhost:3000](http://localhost:3000) or [http://localhost:3000/login](http://localhost:3000/login) to sign in. Login checks active users in the PostgreSQL `users` table and redirects reporters to `/student`, technicians to `/technician`, and unit heads to `/unit-head`. Public registration creates active Reporter accounts only; Unit Heads manage technician accounts at `/unit-head/technicians`, including creating accounts, editing names/emails/specialties, setting temporary passwords, and deactivating/reactivating access. Technicians must replace temporary passwords at first sign-in; password hashes are never displayed, password resets invalidate existing sessions, and accounts with open assignments must have those tasks reassigned before deactivation. The opt-in seeder described below remains available for initial setup. Sessions use an HTTP-only signed cookie. The Unit Head account must be provisioned directly in the deployed database. The reporter dashboard shows complaints and status updates belonging to the signed-in reporter; reporters can open each complaint to view its description and status history. The Unit Head portal lists all campus complaints, highlights new or unassigned reports, provides complaint details and lifecycle history, and allows Unit Heads to assign an active technician and priority. Reporters can submit facility complaints from `/student/submit`; submitted records receive a unique ticket number, initial status, and history event. The technician workbench at `/technician` shows only tasks assigned to the signed-in technician, supports Assigned and In Progress queues, and includes a Completed view. Technicians can start work with optional progress notes and mark work Resolved with a required resolution note.

The sixth consecutive incorrect password locks an account for 30 seconds. Each later incorrect password after the previous lockout expires doubles the timeout, up to 15 minutes. HTTP 429 login errors show the remaining lockout duration and include a `Retry-After` header; a successful login after the lock expires clears the failure count. Failed-login counters and lock expiry are stored in the `users` table.

Complaint photos are uploaded directly from the browser to a private Vercel Blob store, avoiding the serverless request-body limit. Create a private Blob store and set its read/write token as `BLOB_READ_WRITE_TOKEN` in `frontend/.env.local` and in the Vercel project's Environment Variables for each deployment environment. Do not commit the token. Reporters can attach up to three JPG/PNG images, each up to 5 MB. Photos are visible to the reporter who submitted the complaint, Unit Heads, and the technician currently assigned to that complaint.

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

### Sprint 2 starter accounts

After applying migrations, seed one Unit Head and one or more technicians with the frontend's opt-in seeder. It reads account data from `frontend/.env.local`; no passwords are stored in migrations or committed files. Set `SPOTFIX_UNIT_HEAD_JSON` to an object with `fullName`, `email`, and a unique password (12–72 UTF-8 bytes). Set `SPOTFIX_TECHNICIANS_JSON` to a non-empty array of objects with those fields plus `specialty`. Passwords are hashed before insertion. Existing accounts are updated only when their role already matches; the seeder refuses to change a user's role.

For example, the values should have these shapes (replace all placeholders and use unique passwords):

```text
SPOTFIX_UNIT_HEAD_JSON={"fullName":"Facilities Unit Head","email":"unit-head@example.edu","password":"replace-with-a-private-password"}
SPOTFIX_TECHNICIANS_JSON=[{"fullName":"Technician One","email":"technician@example.edu","password":"replace-with-another-private-password","specialty":"HVAC"}]
```

Run from the frontend folder:

```powershell
npm run seed:accounts
```

The Sprint 2 migration adds `complaints.photo_url` and renames the existing assignment and status-history note columns to `assigned_to` and `notes`, preserving their data. Complaint submission stores the first uploaded photo path in `complaints.photo_url` and all photo metadata in `complaint_attachments`. Private Blob storage must be configured as described above before photo uploads are available.

### Complaint status transitions

Complaint status changes follow `Submitted -> Assigned -> In Progress -> Resolved -> Closed`. Unit Head assignment moves a complaint from Submitted to Assigned; the assigned technician can move it to In Progress and then Resolved; a Unit Head can close a Resolved complaint with `PATCH /api/complaints/:id/status`. Invalid or skipped transitions are rejected. Each successful transition updates the complaint and writes a `status_history` row with the actor and timestamp in the same transaction.

## Application status

The backend contains the Prisma/PostgreSQL schema and migrations. The frontend supports role-based login and Reporter registration, reporter complaint submission/listing/details, a technician workbench for assigned repairs, and a Unit Head dashboard at `/unit-head` with complaint, category, priority, workload, and attention summaries. The Unit Head complaint queue is at `/unit-head/complaints`. Technician updates use the shared transition rules and record progress/resolution notes in `status_history`; Unit Heads can close a resolved complaint from its detail page after reviewing the technician's resolution.
