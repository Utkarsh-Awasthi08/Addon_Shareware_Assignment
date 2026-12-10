# EventCraft — Event Management & Registration Platform

Full-stack multi-tenant event management, no-code landing page builder, dynamic registration form builder, free ticketing platform, and platform administration panel built with **Next.js 16 (App Router)**, **PostgreSQL + Prisma**, **Tailwind CSS v4 + shadcn/ui**, and **Zod**.

---

## Implemented Modules & Bonus Features

- **Module 1 — Organization Registration & Authentication**
  - Organization sign-up (`/register`) and sign-in (`/login`) with `bcryptjs` password hashing, HTTP-only HS256 JWT cookies (`jose`), and optional logo upload (`public/uploads/logos`).
  - Dual-layer server-side protection via `src/proxy.ts` and `src/lib/auth.ts` (`getAuthenticatedOrg()`, `requireAuthenticatedOrg()`, `requireApiOrg()`).
- **Module 2 — Organization Dashboard (`/dashboard`)**
  - Organization-scoped KPI cards (`Total Events`, `Active Events`, `Total Registrations`), **Upcoming** vs **Past** event tabs, Recent Registrations table, loading skeletons, and empty states.
- **Module 3 — Event Creation & Media (`/dashboard/events/new`)**
  - Create & edit events (`name`, `category`, `description`, `date`, `startTime`, `endTime`, `isOnline` / `venue`, `organizerName`, contact details, banner, logo, **`galleryUrls`** multi-image gallery, and **`promoVideoUrl`** YouTube/Vimeo embed support).
- **Module 4 — No-Code Landing Page Builder (`/dashboard/events/[id]/builder`)**
  - **3 distinct layout templates** (`modern`, `classic`, `minimal`), custom primary accent color, background presets, font families (`sans`, `serif`, `mono`), Hero editor, and all 7 modular page sections (`about`, `schedule`, `speakers`, `sponsors`, `venue`, `faqs`, `contact`).
  - **HTML5 drag-and-drop section reordering** with visible grip handles (plus accessible Move Up / Move Down buttons) and split-screen / full-screen responsive live preview via reusable `EventLandingPageRenderer`.
- **Module 5 — Dynamic Registration Form Builder (`/dashboard/events/[id]/form-builder`)**
  - Split-screen editor with 11 common field presets and **10 field types**: `short_text`, `long_text`, `email`, `phone`, `number`, `dropdown`, `radio`, `checkbox`, `date`, and **`file`** (`PDF`, `PNG`, `JPG`, `WebP` up to 5 MB via `POST /api/public/uploads`).
  - Custom validation rules (`minLength`/`maxLength` for text fields, `min`/`max` range for numbers) enforced on both client (`DynamicRegistrationForm`) and server (`validateRegistrationForm`).
- **Module 6 — Free Ticket Categories & Capacity (`/dashboard/events/[id]/tickets`)**
  - Free ticket tiers (`General`, `Student Pass`, `VIP`, or custom tiers), per-category seat quotas, overall `maxRegistrations` limit (validated so category sums cannot exceed overall limit), and registration start/end dates with automatic closed states via `computeRegistrationAvailability`.
- **Module 7 — Publishing & Public Link (`/event/[slug]`)**
  - `DRAFT`, `PUBLISHED`, `CLOSED`, and `CANCELLED` lifecycle transitions, customizable URL slugs with uniqueness checks, one-click link copying, and unauthenticated SSR event pages (`404` when `DRAFT`, closed banner when `CLOSED`, cancellation banner when `CANCELLED`).
- **Module 8 — Participant Registration, Email & QR Ticket (`/event/[slug]/confirmation/[registrationCode]`)**
  - Transactional registration endpoint (`POST /api/public/events/[slug]/register`) using PostgreSQL `SELECT ... FOR UPDATE` row locking to prevent overbooking, collision-safe `REG-XXXXXX` confirmation codes, Nodemailer HTML confirmation emails with graceful sandbox logging fallback (`src/lib/email.ts`), and downloadable PNG / printable **QR Ticket Cards** encoding both `registrationCode` and `confirmationUrl`.
- **Module 9 — Event Management Dashboard (`/dashboard/events/[id]` & `/edit`)**
  - Per-event KPIs, ticket category progress bars, **`recharts` Registrations-Over-Time chart** with tooltips, searchable/filterable participants table (search by name/email/phone/code, filter by ticket category and date range), full submission detail modal with clickable `"View / Download File"` links, RFC 4180 **CSV export** (`GET /api/events/[id]/participants/export`) covering fixed + all dynamic columns, Edit Event flow, and Cancel / Delete `AlertDialog` confirmations.
- **Module 10 — Platform Admin Panel (Bonus) (`/admin/login` & `/admin`)**
  - Strictly isolated admin authentication (`admin_session` HTTP-only cookie with `role: "admin"` JWT claim), seeded via `prisma/seed.ts`.
  - Platform-wide KPIs (`Total Organizations`, `Total Events`, `Total Registrations`, `Taken-Down Events`), searchable **Organizations** tab (Activate / Deactivate enforcing immediate login and dashboard lockout), and **All Events** tab (Take Down with reason / Restore enforcing public page removal notice and blocked bookings).

---

## Architecture, Security & Database Design

- **Framework:** Next.js 16 (App Router) with React 19, Server Components, API Route Handlers, and `src/proxy.ts` request guard.
- **Database:** **PostgreSQL + Prisma ORM** with `Organization`, `Admin`, `Event`, `TicketCategory`, and `Registration` tables (`onDelete: Cascade` / `SetNull` relational integrity, JSON columns for dynamic landing pages, forms, and submitted form answers, and `SELECT ... FOR UPDATE` row locks during registration).
- **Security Controls:**
  - Passwords hashed with `bcryptjs` (`12` rounds).
  - Separate signed HS256 HTTP-only JWT cookies for organizations (`org_session`) and platform admins (`admin_session`) with strict role claims so tokens cannot cross boundaries.
  - Server-side multi-tenant ownership checks (`getEventWithOwnershipCheck`) on every event management endpoint returning `403`/`404`.
  - Magic-byte and MIME/size validation on all file uploads (`src/lib/storage.ts`), served with `X-Content-Type-Options: nosniff`.
  - `.env` and `/public/uploads/*` are git-ignored; all secrets are read from environment variables.

---

## Route & API Directory

| Area | Key Routes / Endpoints |
|---|---|
| **Public Pages** | `/`, `/register`, `/login`, `/event/[slug]`, `/event/[slug]/confirmation/[registrationCode]` |
| **Organization Dashboard** | `/dashboard`, `/dashboard/events/new`, `/dashboard/events/[id]`, `.../edit`, `.../builder`, `.../form-builder`, `.../tickets` |
| **Platform Admin** | `/admin/login`, `/admin` |
| **Auth APIs** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` |
| **Event & Analytics APIs** | `GET/POST /api/events`, `GET/PUT/DELETE /api/events/[id]`, `PATCH .../status`, `GET/PUT .../landing-page`, `GET/PUT .../form`, `GET/PUT .../tickets`, `GET .../participants`, `GET .../participants/export`, `GET /api/dashboard`, `POST /api/uploads` |
| **Public Registration APIs** | `GET /api/public/events/[slug]`, `POST /api/public/events/[slug]/register`, `GET /api/public/registrations/[registrationCode]`, `POST /api/public/uploads` |
| **Admin APIs** | `POST /api/admin/auth/login`, `POST /api/admin/auth/logout`, `GET /api/admin/auth/me`, `GET /api/admin/overview`, `GET /api/admin/organizations`, `PATCH /api/admin/organizations/[id]/status`, `GET /api/admin/events`, `PATCH /api/admin/events/[id]/takedown` |

---

## Local Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Start PostgreSQL (local or Docker)**

   ```bash
   docker run -d --name eventcraft-postgres \
     -e POSTGRES_USER=postgres \
     -e POSTGRES_PASSWORD=postgres \
     -e POSTGRES_DB=event_platform \
     -p 5432:5432 postgres:16-alpine
   ```

3. **Configure environment variables**

   ```bash
   cp .env.example .env
   ```

   Update `DATABASE_URL` (match your PostgreSQL port/credentials), generate a strong `JWT_SECRET`:

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

   *(Optional)* Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `EMAIL_FROM` for real email delivery (when blank, confirmation emails are safely logged to the server console).

4. **Run database migrations & seed the platform admin**

   ```bash
   npx prisma migrate dev
   npx prisma db seed
   ```

   Default seeded admin credentials (override via `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env`):
   - **Email:** `admin@eventcraft.local`
   - **Password:** `Admin@12345`

5. **Run the development server**

   ```bash
   npm run dev
   ```

   - App & Organization Portal: [http://localhost:3000](http://localhost:3000)
   - Platform Admin Portal: [http://localhost:3000/admin/login](http://localhost:3000/admin/login)

---

## Testing & Verification

Run automated unit tests, TypeScript checks, linting, and production build:

```bash
npm test
npx tsc --noEmit
npm run lint
npm run build
```
