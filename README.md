# HealthFlow

HealthFlow is a doctor appointment booking and online consultation platform. This repository is organized as a React frontend and an Express API.

## Requirements

- Node.js 26 LTS (or another currently supported LTS release), with npm
- MongoDB locally or a MongoDB Atlas deployment
- Git

## Project layout

```text
healthflow/
├── frontend/          # React SPA (Vite)
└── backend/           # Express REST API
```

Both apps are intentionally scaffolded separately. Their package dependencies and development commands are managed from their respective directories.

## Install

Open two terminals from the project root:

```powershell
cd frontend
npm ci
```

```powershell
cd backend
npm ci
```

Use `npm install` only when intentionally changing dependencies, and commit the resulting lockfile changes.

## Run

Start the frontend:

```powershell
cd frontend
npm run dev
```

Start the API in a second terminal:

```powershell
cd backend
Copy-Item .env.example .env
npm run dev
```

The API health endpoint is `http://localhost:5000/api/health`. The frontend development server prints its local URL when it starts. To check the API in PowerShell, run `Invoke-RestMethod http://localhost:5000/api/health`.

## Configuration

Copy `backend/.env.example` to `backend/.env`, set `MONGODB_URI`, and generate two different secrets for `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`. Generate each independently in PowerShell with:

```powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

Paste each output into its corresponding `.env` value. The server rejects blank, short, or identical signing secrets. Never commit `.env` files or real credentials.

For local frontend configuration, copy `frontend/.env.example` to `frontend/.env`. The default `VITE_API_URL=/api` uses the Vite development proxy.

## Deployment

The checked-in deployment templates use Render for the API, Vercel for the React app, and MongoDB Atlas. Other providers can be used if they supply the same environment variables and HTTPS behavior.

### 1. Prepare MongoDB Atlas

- Create a production cluster and a dedicated database user with only the permissions HealthFlow needs.
- Set `MONGODB_URI` in the API provider's secret environment. Do not commit the URI or embed it in frontend variables.
- Restrict Atlas network access to the API provider's documented outbound addresses or private network connection. Do not leave a broad `0.0.0.0/0` rule enabled for production.
- Enable backups and test a restore process before storing real user data.

### 2. Deploy the API

- Connect the GitHub repository to Render and use the root `render.yaml` blueprint. It configures `backend/`, `npm ci`, `npm start`, and `/api/health`.
- Attach an HTTPS custom domain such as `api.your-domain.example`.
- Set `MONGODB_URI` to the Atlas connection string and `FRONTEND_ORIGIN` to the exact browser origin, such as `https://app.your-domain.example` (no trailing slash).
- The blueprint generates distinct JWT secrets. Keep them in Render's secret environment and rotate them deliberately; changing signing secrets invalidates existing tokens.
- Render supplies `PORT`. `NODE_ENV=production` is set by the blueprint, so auth cookies use the `Secure` flag. The API trusts one proxy hop for correct client-IP rate limiting; adjust this if the hosting topology differs.

### 3. Deploy the frontend

- Import the same GitHub repository into Vercel and set the project root directory to `frontend/`.
- Use `npm run build` and `dist` as the output directory. `frontend/vercel.json` sends client-side routes back to the SPA entry point.
- Set the build-time environment variable `VITE_API_URL` to the full API URL ending in `/api`, for example `https://api.your-domain.example/api`.
- Attach an HTTPS custom domain such as `app.your-domain.example` and set the API's `FRONTEND_ORIGIN` to that exact origin. Production builds fail if `VITE_API_URL` is missing, non-HTTPS, or does not end in `/api`.

The frontend and API must use HTTPS hostnames under the same registrable domain because auth cookies use `SameSite=Lax` (for example, `app.your-domain.example` and `api.your-domain.example`). The default `*.vercel.app` and `*.onrender.com` domains are cross-site; using them together can prevent cookie-based authentication from working. Configure the custom domains before testing login, refresh, and logout.

After deployment, confirm that `https://api.your-domain.example/api/health` returns HTTP 200 with `status: "ok"` and `database: "connected"`. The endpoint returns HTTP 503 when the MongoDB connection is not ready. Run `npm run specializations:seed` from the backend service shell once, then provision the first admin with the documented `ADMIN_*` environment values and `npm run admin:bootstrap`; remove the temporary admin password from the provider environment after bootstrap.

### 4. GitHub and CI

`.github/workflows/ci.yml` runs the backend unit tests and frontend production build on pushes and pull requests using Node.js 26. The tests do not require MongoDB; database integration checks still need a configured test database.

Use feature branches and pull requests into `main`; wait for CI before merging. For a new GitHub repository, initialize and push the source from the project root:

```powershell
git init
git add .
git commit -m "Initial HealthFlow application"
git branch -M main
git remote add origin https://github.com/<YOUR-ACCOUNT>/HealthFlow.git
git push -u origin main
```

`frontend/package-lock.json` and `backend/package-lock.json` pin dependency versions; CI and the Render build use `npm ci` for reproducible installs. Use `npm ci` for clean local installs as well, and use `npm install` only when intentionally changing dependencies. Never commit `.env` files, production credentials, or real patient records.

HealthFlow is not a compliance-certified medical system. Do not use it with real patient information until security, privacy, operational, and applicable regulatory reviews are complete. Online calls remain demo mode; this deployment does not add WebRTC.

## Authentication

- `POST /api/auth/register/patient` and `POST /api/auth/register/doctor` create role-specific accounts. Doctor registration creates an account only; professional profile setup and approval happen later.
- `POST /api/auth/login` authenticates patients, doctors, and provisioned administrators.
- `POST /api/auth/refresh` rotates the refresh session; `POST /api/auth/logout` revokes it; `GET /api/auth/me` returns the signed-in user's safe profile.
- Access and refresh JWTs are sent only as HTTP-only cookies. Passwords are bcrypt-hashed, refresh tokens are stored as SHA-256 digests, sessions rotate on refresh and are checked on authenticated requests, auth endpoints are rate-limited, and mutating auth requests reject a mismatched browser `Origin`.
- Portal routes require an authenticated user with the matching role. The API checks that the account is active and restricts administrative endpoints to the admin role.

Cookies use `SameSite=Lax`; production frontend/API deployments should use same-site hostnames and HTTPS. The `Secure` cookie flag is enabled in production.

There is no public admin registration endpoint. To provision the first administrator, set `ADMIN_EMAIL`, `ADMIN_FIRST_NAME`, `ADMIN_LAST_NAME`, and `ADMIN_PASSWORD` in the process environment and run `npm run admin:bootstrap` from `backend/`. Use a secure environment/secret manager for these values; the one-time bootstrap refuses to create another initial admin if one already exists.

To load the starter specialty categories for doctor profile setup, run `npm run specializations:seed` from `backend/`. This idempotent seed does not create user or patient records.
Run `npm test` from `backend/` to run time-zone, appointment, availability, consultation, and admin input-validation tests.

## Patient endpoints

All patient endpoints require an active patient session; the patient ID is taken from the authenticated session, never from request data.

- `GET /api/patients/me/profile` reads the signed-in patient's profile.
- `PATCH /api/patients/me/profile` updates first/last name, optional E.164 phone number, and preferred IANA time zone.
- `GET /api/patients/me/dashboard` returns real upcoming/recent appointment records and counts. Empty results mean no matching appointments are stored.
- `GET /api/patients/booking-availability?doctorId=<id>&date=YYYY-MM-DD` lists currently open slots for an approved provider, using the provider's local date and time zone.
- `POST /api/patients/appointments` accepts `{ "doctorId": "<id>", "date": "YYYY-MM-DD", "startTime": "HH:mm", "reason": "optional" }` and creates a pending appointment.
- `GET /api/patients/me/appointments` provides the signed-in patient's appointments with status filtering and pagination. `GET /api/patients/me/appointments/:appointmentId` reads one appointment owned by that patient.
- `POST /api/patients/appointments/:appointmentId/cancel` cancels a future pending/confirmed appointment. `PATCH /api/patients/appointments/:appointmentId/reschedule` accepts a new `{ "date": "YYYY-MM-DD", "startTime": "HH:mm" }`; a rescheduled appointment returns to pending so the provider can confirm the new time.
- `GET /api/patients/me/consultations` lists up to 100 of the signed-in patient's most recent confirmed/completed appointments and consultation status. `GET /api/patients/me/consultations/:appointmentId` reads only that patient's own record; visit notes and prescriptions are returned after the consultation is completed.

Patient profile data is intentionally limited to contact and display preferences; no date of birth or other unnecessary sensitive data is collected in this phase.
Booking rechecks the approved profile, active account, date-specific or weekly schedule, and current reservations on the server. An atomic unique reservation key prevents concurrent double-booking; cancellation releases that reservation. Local times that fall in a daylight-saving gap or repeat are not offered. Fees are snapshotted onto the appointment, but payments are not connected.

## Doctor endpoints

- `GET /api/specializations` lists active categories used during professional profile setup.
- Public discovery is available through `GET /api/doctors`. Optional query parameters: `q` searches provider names, specialties, and locations; `specialization` filters by an active specialty slug; `location` searches city/region/country; `minFeeCents` and `maxFeeCents` filter consultation fees; `page` and `limit` control pagination (up to 30 results).
- `GET /api/doctors/:doctorId` returns a public profile only when the doctor is approved, the account is active, and at least one associated specialization is active. The response includes published ratings/reviews and recurring weekly hours in the provider's time zone. Weekly hours are not live appointment slots.
- `GET /api/doctors/me/profile` reads the signed-in doctor's profile; `PUT /api/doctors/me/profile` creates or updates it. Saving profile changes returns the registration state to `pending` so an administrator can review the latest details.
- `GET /api/doctors/me/availability` and `PUT /api/doctors/me/availability` read or replace one weekday's recurring slots. Weekday numbers use JavaScript convention: `0` is Sunday and `6` is Saturday. Each day's slots are stored together and validated for overlap.
- `GET /api/doctors/me/dashboard` and `GET /api/doctors/me/appointments` return stored appointment data. `GET /api/doctors/me/appointments/:appointmentId/patient` only returns patient details when the appointment belongs to that doctor's profile.
- `POST /api/doctors/me/appointments/:appointmentId/accept` and `POST /api/doctors/me/appointments/:appointmentId/reject` allow only the assigned doctor to respond to a future pending request. Rejecting releases the reserved slot.
- `GET /api/doctors/me/consultations` lists up to 100 of the signed-in doctor's most recent confirmed/completed appointments. `GET /api/doctors/me/consultations/:appointmentId` reads a record assigned to that doctor's profile.
- `POST /api/doctors/me/appointments/:appointmentId/consultation/start` starts a record for a confirmed appointment from 15 minutes before its scheduled start through 24 hours after its scheduled end. `PATCH /api/doctors/me/consultations/:appointmentId/notes` accepts `{ "clinicalNotes": "..." }`; `POST /api/doctors/me/consultations/:appointmentId/prescriptions` accepts validated prescription items; `POST /api/doctors/me/consultations/:appointmentId/complete` completes the visit and releases its appointment reservation. `GET /api/doctors/me/prescriptions` lists up to 100 of the doctor's most recently issued prescriptions.

Doctor dashboards, appointment responses, and admin approval workflows are implemented. Payments remain later work.
The directory intentionally has no fictional fallback providers; it stays empty until doctor profiles have been created and approved.
Consultation records, doctor notes, and prescriptions are implemented with patient/doctor ownership checks. Online consultation remains **demo mode**: there is no WebRTC signaling or peer-to-peer audio/video connection, so the interface does not claim that a live call works.

## Admin endpoints

All `/api/admin` endpoints require an authenticated administrator session.

- `GET /api/admin/dashboard` returns live counts for patients, doctor profiles, appointments, pending doctor reviews, pending appointment requests, and specializations.
- `GET /api/admin/doctors?registrationStatus=pending&page=1&limit=20` lists doctor profiles. `PATCH /api/admin/doctors/:doctorId/review` accepts `{ "decision": "approve" }` or `{ "decision": "reject", "rejectionReason": "..." }`. Rejection reasons are required. `PATCH /api/admin/doctors/:doctorId/account-status` accepts `{ "accountStatus": "active" }` or `{ "accountStatus": "suspended" }`.
- `GET /api/admin/patients?q=<name-or-email>&accountStatus=active&page=1&limit=20` lists patient accounts. `PATCH /api/admin/patients/:patientId/account-status` accepts the same account status values.
- `GET /api/admin/appointments?status=pending&q=<appointment-code>&page=1&limit=20` provides a read-only monitoring view. Status changes remain within patient/doctor appointment workflows.
- `GET /api/admin/specializations` includes active and inactive categories. `POST /api/admin/specializations` creates `{ "name": "...", "slug": "...", "description": "..." }`; `PATCH /api/admin/specializations/:specializationId` updates those fields and `isActive`. Categories are deactivated rather than deleted so existing references remain valid.

Suspending or reactivating a patient/doctor account revokes its active refresh sessions. Doctor review approval does not override a suspended account.

## Architecture and implementation plan

- `frontend/src` will contain pages, shared components, layouts, routes, hooks, context, assets, and API services.
- `backend/src` contains configuration validation, controllers, middleware, routes, Mongoose models, domain services, and shared utilities.
- MongoDB documents relate users to doctor profiles, appointments, consultations, prescriptions, reviews, specializations, and refresh sessions.
- Appointment timestamps will be persisted in UTC; doctor availability will be defined in the doctor's IANA time zone.
- Booking enforces approved-doctor status, schedule availability, patient authorization, time-zone conversion, and atomic prevention of double-booking.
- Online calls will be labelled demo mode until WebRTC signaling and peer connections are implemented and tested.

## Database model foundation

The Mongoose models in `backend/src/models` define `User`, `Doctor`, `Specialization`, `Availability`, `Appointment`, `Consultation`, `Prescription`, `Review`, and `RefreshSession`. Doctor profiles reference users and specializations; appointments reference the patient user and doctor profile; each consultation is unique to an appointment; prescriptions reference a consultation and its participants.

Indexes enforce unique account emails, doctor profiles per user, appointment codes, one consultation and review per appointment, and one active reservation per doctor/start time. Appointment reservation keys are kept out of normal query results and are populated for pending/confirmed records. Sensitive password hashes, consultation notes, appointment reasons, and prescription contents are excluded from default selection and serialization; APIs use explicit response mapping. Consultation endpoints enforce patient/doctor ownership and role access.

Development proceeds in phases: project foundation; frontend navigation and UI; API foundation; database and models; authentication; patient and doctor features; discovery and booking; dashboards; consultation records (demo-mode only); admin tools; tests; deployment and documentation.

## Current phase

Phase 1 established the project skeleton and local development entry points. Phase 2 added responsive pages and portal UI. Phase 3 added the Express API foundation; Phase 4 added MongoDB models and connection lifecycle. Phase 5 added authentication, rotating refresh sessions, and protected portal routes. Phase 6 added patient profile management and a dashboard backed by stored appointment queries. Phase 7 added doctor profiles, approval-aware status, weekly availability, dashboards, appointment lists, and appointment-scoped patient details. Phase 8 added public doctor discovery, filtering, ratings, profiles, and recurring schedule display. Phase 9 added appointment requests, availability checks, patient cancellation/rescheduling, and double-booking protection. Phase 10 connects doctor dashboards and appointment lists to accept/reject actions. Phase 11 adds ownership-checked consultation records, clinical notes, prescriptions, and appointment completion; real WebRTC calling is not implemented. Phase 12 adds admin statistics, doctor reviews, account suspension/reactivation, appointment monitoring, and specialization management. Phase 13 adds focused unit tests for time zones, appointment windows, booking/availability schemas, consultation schemas, and admin validation. Phase 14 adds Render/Vercel deployment templates, production API URL validation, database-aware health checks, lockfiles, and GitHub Actions CI. Local validation on Node.js 26 passed all 14 backend unit tests and the frontend production build. A MongoDB-backed synthetic end-to-end run passed 14 workflow checks across patient, doctor, and admin flows; temporary test records were removed. Hosted deployment remains untested. Real WebRTC calling and payments are future work.
