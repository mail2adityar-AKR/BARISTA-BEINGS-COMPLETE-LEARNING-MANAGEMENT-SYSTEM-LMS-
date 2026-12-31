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

## Required Credentials (`.env.example`)

Configure these server-side environment secrets before enabling live billing, messaging, or large video storage:
- **Payments**: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
- **Email**: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`
- **WhatsApp / SMS**: `WHATSAPP_API_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `SMS_API_KEY`
- **Live Classes**: `ZOOM_CLIENT_ID`, `ZOOM_CLIENT_SECRET`, `GOOGLE_MEET_WORKSPACE_DOMAIN`
- **Object Storage**: `STORAGE_BUCKET_NAME`, `STORAGE_REGION`, `STORAGE_ACCESS_KEY_ID`, `STORAGE_SECRET_ACCESS_KEY`
