# Barista Beings LMS — Setup & Delivery Guide

This application is a full-stack Learning Management System (LMS) for **Barista Beings** featuring a public course discovery website, public admission inquiry form, public certificate verification, and three dedicated role-based portals (**Super Admin**, **Trainer**, and **Student**).

> **Note on Database Backend**: Because the project reached the Cloud SQL quota limit (`DEVELOPER_EDITION_QUOTA_PER_PROJECT_EXHAUSTED`), persistence is implemented on **Firebase Firestore** and **Firebase Authentication** (Google Sign-In) with strict role-based security rules (`firestore.rules`) and a complete collection blueprint (`firebase-blueprint.json`).

## Included Portals & Modules

1. **Public Website**: Homepage, Course Catalog (search + category/mode filters), Course Detail pages (modules, lessons, outcomes, fees, batches), Trainers, FAQs, Admission Inquiry form (with DPDP consent checkbox), and public Certificate Verification (`BB-2026-0001`, `BB-2026-0004`).
2. **Super Admin Portal**: Dashboard & Recharts analytics, Students, Trainers (public bio vs. private PII split), Courses, Categories, Curriculum (modules & lessons), Batches, Class Schedule, Admission Inquiries (with **Convert to Student** enrollment workflow), Attendance, Assignments, Assessments, Payments/Invoices (INR), Certificates (approve/issue/revoke/print), Notifications, Reports (CSV exports), File Storage dashboard, and Settings + Audit Logs.
3. **Trainer Portal**: Assigned Courses & Batches, Students, Schedule, Attendance marking, Assignment creation & grading, **9-criteria Practical Barista Assessments**, Results, Resources, Notifications, Profile.
4. **Student Portal**: Dashboard, My Courses (lesson viewer + progress tracking), Learning Materials, Assignment submissions, Quizzes & Exams (answer keys isolated in `quizAnswerKeys`), Practical Assessments, Attendance, Payments (INR invoices + honest Razorpay config check), Issued Certificates (printable), Notifications, Profile.

## Demo Data & Seeding

The repository ships with clearly labeled sample records (`isDemo: true`) including:
- 10 Barista Beings courses
- 5 categories & 5 trainers
- 30 students & 5 batches
- Sample schedules, enrollments, attendance, assignments, submissions, quizzes, practical assessments, INR invoices, certificates, inquiries, announcements, and resource metadata.

To persist the sample dataset to Firestore:
1. Open the LMS Portal and click **Sign In with Google** using the bootstrapped administrator email (`mail2adityar@gmail.com`).
2. Click **Seed / Reset Demo Data** in the top bar (or inside **Admin → Settings → Reset Demo Database**).

## Backend API Endpoints (`server.ts`)

- `GET /api/integrations/status` — Reports real runtime configuration status for Razorpay, SMTP Email, WhatsApp Business API, SMS, Google Meet/Zoom, and Cloud Object Storage without exposing secrets.
- `POST /api/payments/razorpay/order` — Refuses to fake payment success; returns `503` with required env vars until Razorpay keys are configured.
- `POST /api/payments/razorpay/verify` — Performs timing-safe HMAC-SHA256 verification on `razorpay_order_id|razorpay_payment_id` against `RAZORPAY_KEY_SECRET`.
- `POST /api/notifications/dispatch` — Checks provider configuration honestly before reporting external email/SMS/WhatsApp dispatch status.
- `POST /api/ai/bi-query` — Optional server-side AI Business Intelligence analyst using `GEMINI_API_KEY` (`gemini-helium`), strictly grounded in the authorized metrics snapshot sent by management without inventing missing figures.

## Advanced Business Management Modules (1–20)

All 20 enhancement modules are integrated directly into the existing Barista Beings LMS portals and share common student, trainer, course, batch, payment, and branch records in Firestore (`branches`, `crmLeads`, `expenses`, `vendorPayments`, `staff`, `leaveRequests`, `payroll`, `inventory`, `equipment`, `suppliers`, `tickets`, `rooms`, `questionBank`, `feedback`, `employers`, `jobs`, `jobApplications`, `alumni`, `automations`, `messageTemplates`, `roles`, `importHistory`, `backups`):

- **Operations**: CRM & Pipeline (with direct Convert-to-Student), Advanced Finance & Accounting, Multi-Branch Management, HR & Staff (leaves & payroll approvals), Inventory & Equipment (transfers & maintenance logs).
- **Academics & Engagement**: Support Tickets (public replies & internal notes), Conflict-Detecting Timetable & Labs, Student Performance Analytics (printable reports), Question Bank (randomized previews), Feedback & Reviews (explicit consent + approval before public display), Placements & Careers, and Alumni Directory.
- **System & Intelligence**: Idempotent Automation Engine, WhatsApp/Email/SMS Templates (honest provider status), Custom Roles & Permissions Matrix, Bulk CSV Import/Export with validation & duplicate detection, Audit Logs, Custom Dashboard Builder, Backup & Recovery Policy Tracker, and AI Business Intelligence reports.

## Master Upgrade ERP Modules

Integrated across **Admin**, **Trainer**, **Student**, and dedicated **Alumni** portals using shared `studentId`, `trainerId`, `courseId`, `batchId`, and `branchId` records with least-privilege RBAC rules deployed in `firestore.rules`:

- **Barista Skill Passport** (`skillPassports`): Tracks all 9 core competencies with rubric criteria, trainer evaluations, automatic proficiency levels (`Foundation`, `Developing`, `Proficient`, `Master`), evidence labels, and expandable history.
- **Practical Lab & Equipment Booking** (`labBookings`): Reserves espresso machines, grinders, brewing/milk stations, classrooms, and labs with live overlap conflict detection and Inventory maintenance warnings.
- **Practical Video Assessment** (`videoAssessments`): Assigns and evaluates recorded tasks with written feedback and Approve / Reject / Request Reassessment workflows. Honors storage config honestly (`metadata_only` or `external_link`).
- **Coffee Tasting & Cupping Management** (`cuppingSessions`, `tastingNotes`): Manages origin flights, sensory scoring (aroma, acidity, body, flavour, aftertaste → SCA-inspired 0–100 score), history, and side-by-side origin comparison charts.
- **Deepened Operations & Intelligence**: Course & Branch Profitability tables in Finance, Stock Movements & Purchase Orders (`stockMovements`, `purchaseOrders`) in Inventory, Communication History (`commLogs`) in Messaging, unified **Analytics Hub** with filters & CSV/PDF exports, all 12 seeded RBAC roles, and expanded AI Management Assistant snapshot covering 7 core executive questions.

### Automated Verification

Run the ERP workflow and Phase 2 security/pricing assertions locally with:
```bash
npx tsx scripts/test-workflows.ts && npx tsx scripts/test-erp-auth.ts
```

## Final ERP Upgrade: 6-Role Auth, Pricing Engine, Staff & Branch Portals

- **Independent Role Login Routes**: `/login/super-admin`, `/login/admin`, `/login/teacher`, `/login/staff`, `/login/student`, `/login/branch-manager`.
  - Passwords are salted and hashed with `scrypt` and verified using `crypto.timingSafeEqual`.
  - Sessions use HMAC-SHA256 signed Bearer tokens held **strictly in React memory** (never `localStorage`/`sessionStorage`), with 8-hour expiry, server revocation on logout/role-switch, and rate limiting on login/bootstrap/reset routes.
  - No passwords are hardcoded in source code. Configure `DEMO_PORTAL_PASSWORD` in server environment secrets before launching, **or** claim/initialize the 6 demo accounts once via the inline **First-Run Security Setup** form on any `/login/*` page (automatically locks once initialized).
  - Password reset honestly checks SMTP configuration; when SMTP is unset, a demo-only reset code is shown for demo accounts.
- **Course & Pricing Management** (`Admin → Course & Pricing`): Fixed, promotional, corporate, and branch-specific pricing, promo coupons, registration fee, GST %, installment plans, capacity, publish/unpublish/archive lifecycle, Live Invoice Simulator, and immutable **Pricing History** (existing student invoices are never retroactively mutated). Live pricing is displayed on the public catalog and course detail pages.
- **Staff Portal** (`/portal/staff`): Dedicated portal for tasks, inquiries/follow-ups, quick student registration, manual fee logs, support tickets, announcements, work schedule, attendance, and leave requests.
- **Branch Manager Portal** (`/portal/branch-manager`): Strictly branch-scoped dashboard for students, trainers, staff, batches, schedules, inventory, equipment health, expenses, revenue, and CSV reports.
- **Demo Mode & Guided Walkthroughs** (`Admin → Demo Mode & Tours`): Authorized role directory, one-click role switching via `/api/auth/demo-switch`, 6 end-to-end walkthrough journeys, and **Reset Demo Data Only** (preserves non-demo records).
- **Functional Audit & System Readiness** (`Super Admin → System Readiness`): Honest module-by-module audit with live server authorization probes (`/api/admin/overview-check`, `/api/branch/overview-check`) and CSV export.

## MongoDB Atlas Integration

The Express backend (`server.ts`) integrates directly with MongoDB Atlas (`MONGODB_URI`, database `MONGODB_DB_NAME`, default `barista`):
- **Automatic Seeding**: On first successful connection, if `users` or `courses` is empty, the server automatically seeds all LMS/ERP collections (`src/lib/mongoSeed.ts`) and the 6 `scrypt`-hashed demo accounts from server-only `DEMO_PWD_*` environment variables.
- **Manual Seed / Reset**: Run `npx tsx scripts/seed-mongodb.ts` (or `--overwrite` to refresh demo documents) once your Atlas Network Access IP list allows connections.
- **Atlas Network Access**: Ensure the runtime outbound IP (or `0.0.0.0/0` during development) is added under **MongoDB Atlas → Network Access → IP Access List**. While unreachable, `/api/db/health` and `/api/integrations/status` honestly report `connected: false`, and login keeps working via in-memory `scrypt`-hashed accounts.
- **Payments (Auto Pay Demo Flow)**: Razorpay is deferred for now; `POST /api/payments/autopay` provides a full server-authoritative Auto Pay demo settlement flow persisted to MongoDB (`payments`, `students`, `auditLogs`).
- **REST Endpoints**: `GET /api/db/health`, `POST /api/db/seed`, `GET /api/db/bootstrap`, `POST /api/db/inquiries`, `GET /api/db/certificates/verify/:code`, `PUT /api/db/:collection/:id`, `DELETE /api/db/:collection/:id`.

## Required Credentials (`.env.example`)

Configure these server-side environment secrets before enabling live billing, messaging, or large video storage:
- **MongoDB Atlas**: `MONGODB_URI`, `MONGODB_DB_NAME`
- **Demo Portal Auth**: `DEMO_PWD_SUPER_ADMIN`, `DEMO_PWD_ADMIN`, `DEMO_PWD_TEACHER`, `DEMO_PWD_STAFF`, `DEMO_PWD_STUDENT`, `DEMO_PWD_BRANCH_MANAGER` (or optional fallback `DEMO_PORTAL_PASSWORD`)
- **Payments**: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
- **Email**: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`
- **WhatsApp / SMS**: `WHATSAPP_API_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `SMS_API_KEY`
- **Live Classes**: `ZOOM_CLIENT_ID`, `ZOOM_CLIENT_SECRET`, `GOOGLE_MEET_WORKSPACE_DOMAIN`
- **Object Storage**: `STORAGE_BUCKET_NAME`, `STORAGE_REGION`, `STORAGE_SECRET_ACCESS_KEY`, `STORAGE_ACCESS_KEY_ID`
