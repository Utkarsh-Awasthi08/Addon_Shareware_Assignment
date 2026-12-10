# EventCraft — Event Management & Registration Platform

Full-stack multi-tenant event management and free registration platform built with **Next.js (App Router)**, **PostgreSQL + Prisma**, **Tailwind CSS + shadcn/ui**, and **Zod**.

## Current Implementation Status

- **Module 1 — Organization Registration & Authentication** (Completed)
  - Organization sign-up with optional logo upload (`/public/uploads/logos`), password hashing (`bcryptjs`), and Zod validation
  - Login, logout, and `/api/auth/me` endpoints using HTTP-only HS256 JWT cookies (`jose`)
  - Two-layer server-side route protection (`src/proxy.ts` + `src/lib/auth.ts` Data Access Layer)
  - Responsive `/register`, `/login`, and protected `/dashboard` shell UI using `shadcn/ui`
- **Module 2 — Organization Dashboard** (Completed)
  - Added foundational `Event` and `Registration` Prisma models linked to `Organization`
  - Protected `GET /api/dashboard` endpoint and server-side `getOrganizationDashboardData()` DAL helper enforcing strict `organizationId` isolation
  - Responsive `/dashboard` with KPI cards, Upcoming/Past event tabs, Recent Registrations table, empty states, skeleton loading, and `/dashboard/events/new` placeholder route
- **Module 3 — Event Creation** (Completed)
  - Expanded `Event` schema with `description`, `category`, `date`, `startTime`, `endTime`, `isOnline`, `venue`, `organizerName`, `contactEmail`, `contactPhone`, `bannerUrl`, `logoUrl`, and `promoVideoUrl`
  - Protected `POST /api/events`, `GET /api/events`, and `GET /api/events/[id]` endpoints with Zod validation (`endTime > startTime`), magic-byte validated banner/logo uploads to `public/uploads/events`, collision-safe unique slug generation, and `403`/`404` ownership checks
  - Responsive 4-section event creation form (`/dashboard/events/new`) with live banner & logo previews and dedicated event workspace page (`/dashboard/events/[id]`)
- **Module 4 — Landing Page Builder** (Completed)
  - Added `landingPageConfig` JSON field on `Event` storing template (`modern` / `classic`), theme (`primaryColor`, `backgroundColor`, `fontFamily`), hero config, and ordered modular sections (`about`, `schedule`, `speakers`, `sponsors`, `venue`, `faqs`, `contact`)
  - Protected `GET /api/events/[id]/landing-page`, `PUT /api/events/[id]/landing-page`, and `POST /api/uploads` endpoints with Zod validation and strict organization ownership checks
  - Reusable `EventLandingPageRenderer` component (also powering live preview and future public event pages) and responsive split-screen/mobile-tabbed builder at `/dashboard/events/[id]/builder`
- **Module 5 — Dynamic Registration Form Builder** (Completed)
  - Added `formFields` JSON column on `Event` initialized with default `Full Name`, `Email`, and `Phone` fields
  - Protected `GET /api/events/[id]/form` and `PUT /api/events/[id]/form` endpoints with Zod validation (enforcing options on dropdown/radio/checkbox fields and unique field keys)
  - Shared `validateRegistrationForm` helper (`src/lib/validateRegistrationForm.ts`) + reusable `DynamicRegistrationForm` component embedded directly inside `EventLandingPageRenderer` (`#register`)
  - Responsive split-screen Form Builder at `/dashboard/events/[id]/form-builder` with 11 quick-add presets, all 9 field types, options manager, and live validation preview
- **Module 6 — Ticket Categories & Capacity** (Completed)
  - Added `TicketCategory` model, `maxRegistrations`, `registrationStartDate`, `registrationEndDate` on `Event`, and `ticketCategoryId` FK on `Registration`
  - Shared `computeRegistrationAvailability` helper (`src/lib/registrationAvailability.ts`) tracking open/scheduled/ended/full states, remaining seats, and sold-out tiers
  - Transactional `GET` / `PUT /api/events/[id]/tickets` endpoints enforcing date order, positive quantities, and protection against shrinking/deleting categories with existing registrations
  - Ticket & Capacity Manager UI at `/dashboard/events/[id]/tickets` plus live ticket cards, remaining seat badges, and automatic closed states inside `EventLandingPageRenderer` / `DynamicRegistrationForm`
- **Module 7 — Publishing & Public Link** (Completed)
  - Added unauthenticated `GET /api/public/events/[slug]` endpoint and public SSR route `/event/[slug]` (returning 404 / unpublished screen when `DRAFT`, rendering the full customized landing page + live ticket tiers + dynamic form when `PUBLISHED` or `CLOSED`)
  - Added protected `PATCH /api/events/[id]/status` endpoint supporting `PUBLISHED` / `DRAFT` / `CLOSED` lifecycle transitions and custom URL slug updates with uniqueness checks
  - Added `PublishingPanel` on `/dashboard/events/[id]` with Publish, Close Registrations, Reopen, Unpublish, Copy Link, Open Public Page, and custom slug controls
- **Module 8 — Participant Registration** (Completed)
  - Expanded `Registration` schema in `prisma/schema.prisma` with `participantName`, `participantEmail`, `participantPhone`, and `formData` JSON
  - Added `src/lib/email.ts` Nodemailer confirmation email helper with SMTP env variables in `.env.example` and graceful fallback when SMTP is unconfigured
  - Added public `POST /api/public/events/[slug]/register` endpoint with server-side form validation (`validateRegistrationForm`), row-locked PostgreSQL `SELECT ... FOR UPDATE` transaction to prevent overbooking, collision-safe `REG-XXXXXX` code generation, and automatic capacity/deadline enforcement
  - Added public `GET /api/public/registrations/[registrationCode]` endpoint and `/event/[slug]/confirmation/[registrationCode]` SSR confirmation screen featuring copyable Registration ID, submitted details summary, and downloadable/printable QR ticket
- **Module 9 — Event Management Dashboard** (Completed)
  - Added organization-scoped `GET /api/events/[id]/participants` (with search, ticket category filter, date range filter, per-event KPIs, per-category breakdown, and daily registration trend counts)
  - Added `GET /api/events/[id]/participants/export` for RFC 4180 CSV export including fixed attendee columns plus every dynamic form field
  - Added `PUT /api/events/[id]` and `DELETE /api/events/[id]` with cascade cleanup + uploaded media deletion, plus `CANCELLED` lifecycle handling displaying a public cancellation banner on `/event/[slug]`
  - Upgraded `/dashboard/events/[id]` with analytics KPI cards, category breakdown progress bars, daily registrations bar chart, searchable/filterable participants table, full submission detail dialog, Cancel & Delete `AlertDialog` confirmations, and `/dashboard/events/[id]/edit`
- **Module 10 — Platform Admin Panel (Bonus)** (Completed)
  - Added `Admin` model, `Organization.isActive`, and `Event.isTakenDown` / `takedownReason` fields in `prisma/schema.prisma`, plus idempotent `prisma/seed.ts` reading `ADMIN_EMAIL` / `ADMIN_PASSWORD`
  - Added strictly isolated `admin_session` HTTP-only JWT authentication (`role: "admin"` claim) with `/api/admin/auth/{login,logout,me}`, `getAuthenticatedAdmin()`, and Next.js proxy protection blocking organizations and unauthenticated users from `/admin/*` and `/api/admin/*`
  - Added `/api/admin/overview`, `/api/admin/organizations` (+ `PATCH .../status`), and `/api/admin/events` (+ `PATCH .../takedown`)
  - Enforced organization deactivation across login/dashboard sessions and event takedowns across `/event/[slug]`, `/api/public/events/[slug]`, and `/api/public/events/[slug]/register`
  - Built `/admin/login` and `/admin` Platform Admin Panel with platform KPIs, searchable Organizations & All Events tables, `AlertDialog` activation/deactivation confirmations, and takedown reason dialogs
- **Bonus Features Across Modules 3, 4, 5, 8 & 9** (Completed)
  - **Module 3:** Added `Event.galleryUrls`, multi-photo gallery uploader in Create/Edit Event forms, and public **Event Gallery** + embedded YouTube/Vimeo **Promotional Video** player on `/event/[slug]`
  - **Module 4:** Added `minimal` 3rd landing page layout template (`modern`, `classic`, `minimal`) and HTML5 drag-and-drop section reordering with grip handles in `/dashboard/events/[id]/builder`
  - **Module 5:** Added `file` registration field type (`POST /api/public/uploads` supporting PDF/PNG/JPG/WebP up to 5 MB), custom text (`minLength`/`maxLength`) and number (`min`/`max`) validation rules enforced client- and server-side, and clickable file links in Participant Details
  - **Module 8 & 9:** Encoded both `registrationCode` and `confirmationUrl` into the downloadable QR ticket pass, and upgraded the dashboard **Registrations Over Time** trend chart to `recharts` with responsive tooltips

---

## Tech Stack & Database Rationale

- **Framework:** Next.js 16 (App Router) for unified SSR, Server Components, API Route Handlers, and request Proxy.
- **Database:** **PostgreSQL** with **Prisma ORM** — chosen for strict relational integrity across Organizations, Events, Ticket Categories, and Registrations (preventing capacity overselling via database transactions while supporting JSON columns for dynamic landing pages and registration forms in later modules).
- **Validation:** **Zod** shared across client forms and server APIs.
- **Auth:** `bcryptjs` password hashing + `jose` JWT tokens stored in `httpOnly`, `SameSite=Lax` cookies.
- **File Storage:** Pluggable `StorageProvider` (`src/lib/storage.ts`) currently saving validated images to `public/uploads`, structured for easy swapping to S3 or Cloudinary.

---

## Local Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   ```bash
   cp .env.example .env
   ```

   Update `DATABASE_URL` and generate a strong `JWT_SECRET`:

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

3. **Run database migrations & seed the platform admin**

   ```bash
   npx prisma migrate dev
   npx prisma db seed
   ```

4. **Start the development server**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) (or [http://localhost:3000/admin/login](http://localhost:3000/admin/login) for Platform Admin access).
