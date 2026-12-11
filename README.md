# EventCraft — Event Management & Registration Platform

A full-stack, multi-tenant Event Management & Registration Platform (inspired by Luma / Eventbrite for free events) built with **Next.js 16 (App Router)**, **PostgreSQL**, **Prisma**, **Tailwind CSS v4**, and **shadcn/ui**.

> **Submission Links**
> - **Live Deployment URL:** [https://addon-shareware-assignment.vercel.app/](https://addon-shareware-assignment.vercel.app/)
> - **Demo Walkthrough Video (3–5 min):** [https://www.loom.com/share/2ec0f8f0b9ea4e7187695faeab72f04f](https://www.loom.com/share/2ec0f8f0b9ea4e7187695faeab72f04f)

---

## Project Overview

EventCraft enables organizations to manage the complete lifecycle of free public and private events without writing code:

- **Organizations (`/register`, `/login`, `/dashboard`):** Register and authenticate into an isolated organization workspace, view KPIs and recent registrations, create/edit/publish/cancel/delete events, design custom event websites using a **no-code Landing Page Builder**, build **dynamic registration forms** with custom validation and file uploads, configure **free ticket categories & capacity limits**, and manage/export attendees via CSV and trend charts.
- **Public Visitors (`/event/[slug]`, `/event/[slug]/confirmation/[registrationCode]`):** Browse published event landing pages without logging in, check real-time seat availability per ticket tier, submit dynamic registration forms (with client + server validation), receive confirmation emails (or dev console fallback), and view/print a **QR-coded digital event ticket**.
- **Platform Admin (`/admin/login`, `/admin`):** Separate, isolated administrator portal to monitor platform-wide organizations, events, and registrations, activate/deactivate organizations, and take down or restore violating events.

---

## Tech Stack & Rationale

| Layer | Technology | Why It Was Chosen |
| --- | --- | --- |
| **Framework** | **Next.js 16 (App Router)**, React 19, TypeScript | Unified full-stack architecture combining SSR public event pages (`generateMetadata` SEO) with REST Route Handlers (`src/app/api/**`), built-in `middleware.ts` route protection, and strict TypeScript safety across server/client boundaries. |
| **Database & ORM** | **PostgreSQL** + **Prisma v6** | Strong relational integrity (`Organization → Event → TicketCategory → Registration`), atomic row-locked transactions (`SELECT ... FOR UPDATE`) to eliminate registration overbooking, and native `Json` columns for flexible no-code landing pages and dynamic form schemas. |
| **Styling & UI** | **Tailwind CSS v4** + **shadcn/ui** (`@base-ui/react`, `lucide-react`) | Accessible, composable UI primitives and responsive layout system without heavyweight CSS runtime overhead. |
| **Validation** | **Zod v4** | Single source of truth for schema validation across API Route Handlers, form/landing-page builders, dynamic registration rules, and client forms. |
| **Authentication & Security** | **bcryptjs** + **jose** (HS256 JWT) + HTTP-only cookies | Salted password hashing (`12` rounds), Edge-compatible JWT verification in middleware, strictly isolated `org_session` and `admin_session` HTTP-only cookies, and server-side multi-tenant checks (`organizationId === authenticatedOrg.id`). |
| **Email & Storage** | **Gmail SMTP** + `StorageProvider` (`/public/uploads`) | Transactional confirmation emails delivered via Gmail SMTP (`smtp.gmail.com` with App Password) with non-blocking console fallback when SMTP env vars are unset locally; storage abstraction (`src/lib/storage.ts`) with magic-byte validation (PNG, JPG, WebP, PDF) so disk storage can be swapped for S3/Cloudinary cleanly. |
| **Analytics & Tickets** | **Recharts** + **qrcode** | Responsive daily registration trend charts (`recharts`) on the event dashboard and scannable QR code generation (`qrcode`) on confirmation tickets. |
| **Testing** | **Node Test Runner (`tsx --test`)** | Lightweight, zero-overhead unit tests (`tests/*.test.ts`) verifying JWT cross-role isolation, capacity/availability logic, validation schemas, CSV escaping, and video embed parsing. |

---

## Local Setup Steps

### 1. Prerequisites

- **Node.js** `>= 20.x` (and `npm`)
- **PostgreSQL** `14+` running locally (or via Docker)

### 2. Clone Repository & Install Dependencies

```bash
git clone https://github.com/Utkarsh-Awasthi08/Addon_Shareware_Assignment.git
cd Addon_Shareware_Assignment
npm install
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your local values:

```bash
cp .env.example .env
```

Generate a cryptographically random 64-character `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

#### Environment Variables Reference

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string used by Prisma (`postgresql://user:password@host:5432/event_platform?schema=public`). |
| `JWT_SECRET` | Yes | Secret key (`>= 16` characters enforced; 64-character random hex recommended) used by `jose` to sign/verify `org_session` and `admin_session` JWT cookies. |
| `NEXT_PUBLIC_APP_URL` | Yes | Base URL of the app (e.g., `http://localhost:3000`), used for shareable links, QR payloads, and confirmation emails. |
| `SMTP_HOST` | Optional | SMTP server hostname (set to `smtp.gmail.com` for Gmail SMTP; leave empty locally to log confirmation emails to console). |
| `SMTP_PORT` | Optional | SMTP port (`587` for STARTTLS or `465` for SSL/TLS; defaults to `587`). |
| `SMTP_USER` | Optional | Gmail account email used for SMTP authentication. |
| `SMTP_PASS` | Optional | 16-character Gmail App Password (spaces removed). |
| `EMAIL_FROM` | Optional | Sender header used in confirmation emails (defaults to `EventCraft <noreply@eventcraft.local>`). |
| `ADMIN_NAME` | Seed only | Platform admin display name created by `npx prisma db seed`. |
| `ADMIN_EMAIL` | Seed only | Platform admin login email created by `npx prisma db seed`. |
| `ADMIN_PASSWORD` | Seed only | Platform admin login password (`>= 8` chars) created by `npx prisma db seed`. |
| `DEMO_ORG_NAME` | Seed only | Sample organization display name created by `npx prisma db seed`. |
| `DEMO_ORG_EMAIL` | Seed only | Sample organization login email created by `npx prisma db seed`. |
| `DEMO_ORG_PASSWORD` | Seed only | Sample organization login password (`>= 8` chars) created by `npx prisma db seed`. |

### 4. Run Database Migrations & Generate Prisma Client

Ensure your PostgreSQL database is running, then apply existing migrations and generate the Prisma client:

```bash
npx prisma migrate dev
npm run db:generate
```

### 5. Seed the Database

Run the idempotent seed script (`prisma/seed.ts`) to create the Platform Admin, a demo Organization (`Tech Society`), a published sample event (`/event/techfest-2027`) with landing page sections, dynamic form fields, 3 ticket categories, and 3 sample registrations:

```bash
npx prisma db seed
```

*(You can also run `npm run db:seed`. Running the seed command multiple times is safe and idempotent.)*

### 6. Start the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 7. Verification Commands

```bash
npm test            # Run unit tests (tests/*.test.ts)
npm run lint        # Run ESLint
npx tsc --noEmit    # Run TypeScript type check
npm run build       # Production Next.js build check
```

---

## Database Schema & ER Diagram

Defined in [prisma/schema.prisma](prisma/schema.prisma) and mapped cleanly to PostgreSQL tables (`organizations`, `admins`, `events`, `ticket_categories`, `registrations`).

```mermaid
erDiagram
    Organization {
        String id PK
        String name
        String email UK
        String phone
        String passwordHash
        String logoUrl "nullable"
        String description "nullable"
        Boolean isActive "default true"
        DateTime createdAt
        DateTime updatedAt
    }

    Admin {
        String id PK
        String name
        String email UK
        String passwordHash
        DateTime createdAt
        DateTime updatedAt
    }

    Event {
        String id PK
        String organizationId FK
        String name
        String slug UK
        String description
        String category
        DateTime date
        DateTime startTime
        DateTime endTime
        Boolean isOnline "default false"
        String venue
        String organizerName
        String contactEmail
        String contactPhone "nullable"
        String bannerUrl "nullable"
        String logoUrl "nullable"
        StringArray galleryUrls "String[] default []"
        String promoVideoUrl "nullable"
        Json landingPageConfig "nullable"
        Json formFields "nullable"
        Int maxRegistrations "nullable"
        DateTime registrationStartDate "nullable"
        DateTime registrationEndDate "nullable"
        EventStatus status "DRAFT | PUBLISHED | CLOSED | CANCELLED"
        Boolean isTakenDown "default false"
        String takedownReason "nullable"
        DateTime createdAt
        DateTime updatedAt
    }

    TicketCategory {
        String id PK
        String eventId FK
        String name
        String description "nullable"
        Int quantity
        Int order "default 0"
        DateTime createdAt
        DateTime updatedAt
    }

    Registration {
        String id PK
        String registrationCode UK
        String eventId FK
        String ticketCategoryId FK "nullable"
        String ticketCategoryName "nullable snapshot"
        String participantName "nullable"
        String participantEmail "nullable"
        String participantPhone "nullable"
        Json formData
        DateTime createdAt
    }

    Organization ||--o{ Event : "hosts"
    Event ||--o{ TicketCategory : "offers"
    Event ||--o{ Registration : "receives"
    TicketCategory |o--o{ Registration : "categorizes"
```

### Key Schema & Integrity Decisions

- **Hybrid Relational + JSON Design:** Core entities (`Organization`, `Event`, `TicketCategory`, `Registration`) use normalized foreign keys and indexes, while `Event.landingPageConfig`, `Event.formFields`, and `Registration.formData` use `Json` columns validated by Zod schemas (`src/lib/validations/`). This avoids complex EAV joins when reordering sections/fields while preserving fast rendering and full answer snapshots.
- **Denormalized Search & Snapshot Columns:** `Registration` stores extracted `participantName`, `participantEmail`, `participantPhone`, and `ticketCategoryName` alongside the complete `formData` JSON so organizer search, filtering, and CSV export remain fast and accurate even if form labels change or a ticket category is later removed (`onDelete: SetNull`).
- **Overbooking Prevention (`SELECT ... FOR UPDATE`):** Public registrations (`POST /api/public/events/[slug]/register`) execute inside `prisma.$transaction` with a PostgreSQL row lock on the target `events` row before computing remaining capacity via `computeRegistrationAvailability()`, eliminating concurrent race conditions on the final seat.
- **Multi-Tenant Cascade & Isolation:** `Organization → Event → TicketCategory & Registration` cascade cleanly on delete (`onDelete: Cascade`), while `Admin` lives in an independent table with its own session cookie (`admin_session`) and middleware guards.

---

## Test Credentials

After running `npx prisma db seed`, the following accounts and sample event URLs are ready for immediate testing (unless overridden in `.env`):

| Role | Login / Entry URL | Email | Password | Notes |
| --- | --- | --- | --- | --- |
| **Organization** | [`https://addon-shareware-assignment.vercel.app/login`](https://addon-shareware-assignment.vercel.app/login) | `demo@techsociety.org` | `DemoOrg@12345` | **Tech Society** — owns the seeded sample event `/event/techfest-2027` with 3 ticket tiers and 3 attendees *(also `/login` on `localhost:3000`)*. |
| **Platform Admin** | [`https://addon-shareware-assignment.vercel.app/admin/login`](https://addon-shareware-assignment.vercel.app/admin/login) | `admin@eventcraft.local` | `Admin@12345` | **Platform Admin** — full platform visibility, org activate/deactivate, event takedown/restore *(also `/admin/login` on `localhost:3000`)*. |

### Quick Sample Public URLs (Seeded)

- **Public Event Landing Page:** [`https://addon-shareware-assignment.vercel.app/event/techfest-2027`](https://addon-shareware-assignment.vercel.app/event/techfest-2027)
- **Sample Confirmation & QR Ticket:** [`https://addon-shareware-assignment.vercel.app/event/techfest-2027/confirmation/REG-DEMO01`](https://addon-shareware-assignment.vercel.app/event/techfest-2027/confirmation/REG-DEMO01)

---

## Features Completed, Skipped & Known Issues

### Completed — Core Modules (1–9)

- [x] **Module 1 — Organization Registration & Auth:** Sign up with logo upload + preview, bcryptjs password hashing, HTTP-only JWT sessions, login/logout, `/api/auth/me`, middleware & `getAuthenticatedOrg()` isolation.
- [x] **Module 2 — Organization Dashboard:** KPI cards (total events, active events, total registrations), Upcoming vs Past event tabs, Recent Registrations table, loading skeletons, and empty states.
- [x] **Module 3 — Event Creation:** Online/offline modes, slug generation with collision handling, organizer defaults, banner/logo uploads, and strict ownership validation.
- [x] **Module 4 — No-Code Landing Page Builder:** Split-screen editor + live preview (`EventLandingPageRenderer`), hero customization, 7 section types (`about`, `schedule`, `speakers`, `sponsors`, `venue`, `faqs`, `contact`), custom image uploads, color/font controls.
- [x] **Module 5 — Dynamic Registration Form Builder:** Preset chips + custom fields across `short_text`, `long_text`, `email`, `phone`, `number`, `dropdown`, `radio`, `checkbox`, `date` (plus `file`), shared client/server validation (`src/lib/validateRegistrationForm.ts`).
- [x] **Module 6 — Ticket Categories & Capacity:** Free ticket tiers (`General`, `Student Pass`, `VIP`, custom), overall `maxRegistrations` cap (enforcing total tier quantities `<= maxRegistrations`), registration start/end window checks, and automatic closed/sold-out states.
- [x] **Module 7 — Publishing & Public Link:** `DRAFT` / `PUBLISHED` / `CLOSED` / `CANCELLED` status transitions, editable URL slugs, copyable public link card, and unauthenticated `/event/[slug]` SSR rendering.
- [x] **Module 8 — Participant Registration:** Transaction-locked registration (`POST /api/public/events/[slug]/register`), unique `REG-XXXXXX` confirmation codes, confirmation page (`/event/[slug]/confirmation/[registrationCode]`), and Gmail SMTP confirmation emails.
- [x] **Module 9 — Event Management Dashboard:** Per-event analytics, participant search + ticket category + date-range filtering, dynamic `formData` modal, CSV export (`/api/events/[id]/participants/export`), full event edit/cancel/delete flows.

### Completed — Bonus Features

- [x] **Module 10 — Isolated Platform Admin Panel:** Dedicated `Admin` table, `admin_session` cookie, `/admin/login`, `/admin` dashboard KPIs, organization activation/deactivation (enforced in login and active org sessions), and event takedown/restore with reason.
- [x] **Multiple Event Gallery Images & Promo Video (Module 3 Bonus):** Multi-image uploader + YouTube/Vimeo safe iframe embed on public landing pages.
- [x] **3 Landing Page Templates & Drag-and-Drop Reordering (Module 4 Bonus):** `modern`, `classic`, and `minimal` templates + drag-and-drop section reordering with Move Up / Move Down buttons.
- [x] **File Upload Form Field & Custom Validation Rules (Module 5 Bonus):** `file` field type (PDF/PNG/JPG/WebP via `/api/public/uploads`) + `minLength` / `maxLength` and `min` / `max` constraints enforced client- and server-side, with clickable download links in participant details.
- [x] **Downloadable / Printable QR Code Ticket (Module 8 Bonus):** Scannable QR ticket card with dedicated print styling and PNG QR image download.
- [x] **Registrations-Over-Time Chart (Module 9 Bonus):** Daily registration bar chart rendered with `recharts`.
- [x] **Unit Test Suite:** 4 unit test suites under `tests/*.test.ts` executed via `npm test`.

### Skipped / Known Issues

- **Local Disk File Storage (`LocalStorageProvider`):** Uploaded images and participant files are written to `/public/uploads` and served via `/api/uploads/[folder]/[filename]`. While great for local development and single-VM deployments, ephemeral serverless environments (e.g., Vercel serverless functions) do not persist local disk writes across cold starts—for serverless production hosting, swap `LocalStorageProvider` in `src/lib/storage.ts` for S3 or Cloudinary.
- **Automated Headless Browser E2E Tests:** UI and API flows were verified interactively in the browser during module builds; automated tests committed in `tests/*.test.ts` focus on unit logic (JWT isolation, availability rules, form validation, CSV formatting, Zod schemas, video embeds) rather than Playwright CI specs.
- **SMTP Credentials Not Bundled:** Outbound confirmation emails depend on `SMTP_*` variables; when `SMTP_HOST` is unset in local dev, `src/lib/email.ts` logs email details to stdout rather than sending live emails.

---

## Assumptions Made

1. **Free Events Only:** As specified by the assignment scope, all registrations and ticket categories are free—no payment gateway or pricing fields are modeled.
2. **Capacity Consistency Rule:** When an organizer configures both an overall `maxRegistrations` limit and individual ticket category seat counts, the sum of all category quantities cannot exceed `maxRegistrations`.
3. **Non-Blocking Confirmation Emails:** Registration persistence inside PostgreSQL takes precedence over email delivery; transient SMTP errors or missing local SMTP credentials are caught and logged cleanly so visitors still receive their on-screen confirmation ID and QR ticket.
4. **Strict Role Cookie Separation:** Organization accounts (`org_session`) and platform administrators (`admin_session`) authenticate against separate tables and cookies; an authenticated organization user cannot access `/admin` or `/api/admin/*`, and vice versa.
5. **Server-Side Tenant Isolation:** All private organizer reads, mutations, participant queries, and CSV exports verify session identity via `getAuthenticatedOrg()` and filter strictly by `organizationId === authenticatedOrg.id` regardless of client input.
