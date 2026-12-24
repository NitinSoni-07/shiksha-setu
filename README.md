# ShikshaSetu — Home Tuition Booking Platform

A Next.js 15 / React 19 / TypeScript application for an admin-managed home tuition marketplace. Parents can browse tutors, compare class/subject-specific fees, save favourites, submit enquiries and track booking status. The Super Admin controls tutor profiles, qualifications, offerings, prices, parent accounts, enquiries, reviews and announcements.

## Implemented in this source package

- Responsive public homepage with class, subject, board, city/locality, teaching-mode, experience, fee-period and budget filters.
- Public tutor search and profile APIs; teacher detail pages show qualifications, offerings, fees and approved reviews.
- Parent registration with mandatory SMS OTP verification; login/logout; SMS OTP password reset.
- Passwords hashed with bcrypt; signed HTTP-only session cookies; session-version invalidation after password reset; account suspension invalidates sessions.
- Parent dashboard with student details, enquiries, status tracking, favourites, profile editing and completed-booking review submission.
- Enquiry records store the class, subject, teaching mode, fee period and quoted fee snapshot. The server checks that the selected tutor teaches the student's class/board/subject and that the fee is still active.
- Super Admin dashboard with parent account suspension, teacher CRUD, teacher qualifications, class/subject offerings, signed Cloudinary image upload, class and subject CRUD, class/subject/mode/period-specific pricing, booking status management, review moderation, announcements and CSV exports.
- PostgreSQL relational schema and initial SQL migration, reference/demo seed data and indexes.
- Redis REST-backed shared rate limiting and short-lived public tutor-search/profile cache. Production API requests fail closed if Redis rate-limiting credentials are missing.
- Origin validation for state-changing API requests, security headers, CSP, HSTS, role checks, Zod input validation, ownership checks, admin audit events and CSV formula-injection mitigation.
- Docker build and compose files, CI workflow, Playwright end-to-end test suite and a k6 10,000-VU ramping load-test scenario.

## Local development

Requirements: Node.js 22+, npm, PostgreSQL 15/16+, and (for OTP/image features) Twilio and Cloudinary accounts. Redis is optional for local development; the middleware uses an in-process development limiter when Redis REST credentials are absent. That in-process limiter is not suitable for production or multiple instances.

1. Copy `.env.example` to `.env`.
2. Set `DATABASE_URL` and a random `SESSION_SECRET` with at least 32 characters.
3. Install dependencies: `npm install`.
4. Generate the Prisma client and apply migrations: `npx prisma generate && npx prisma migrate dev`.
5. Set `SEED_ADMIN_MOBILE` and `SEED_ADMIN_PASSWORD` in your shell for the first owner account. Set `SEED_TEST_PARENT_MOBILE` and `SEED_TEST_PARENT_PASSWORD` only for a test database if you want the seeded Playwright parent.
6. Run `npm run db:seed`.
7. Start the app: `npm run dev`.

The initial admin account is created only by the seed process. Public registration always creates a `PARENT`; there is no public admin registration route. Use a unique owner password and keep it out of source control.

## Required production integrations

Set all secrets in your hosting provider's secret manager, never in frontend code or a committed `.env` file.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Managed PostgreSQL connection string; use the provider's pooler for app traffic where appropriate. |
| `SESSION_SECRET` | 32+ random bytes for signed sessions and OTP HMACs. |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Shared rate limiting and cache. Required in production; API requests fail closed without them. |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER` | SMS delivery for registration and password-reset OTPs. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Server-signed image upload. Server validates JPG/PNG/WebP signatures and a 5 MB limit before forwarding. |
| `APP_URL` | Canonical public origin for deployment/operations. |

The app assumes Indian 10-digit mobile numbers and sends SMS to `+91` numbers. Verify Twilio sender registration and local telecom/DLT requirements before launch. Configure Cloudinary transformations, access controls, retention and backup policy for uploaded tutor images.

## Database deployment

A checked-in PostgreSQL migration is provided in `prisma/migrations`. For a new production database:

```bash
npx prisma generate
npx prisma migrate deploy
npm run db:seed
```

Only run the seed with owner credentials supplied through the environment. Do not run demo/test-parent seeding against a real production database. Use a managed PostgreSQL instance with private networking, TLS, backups, point-in-time recovery and a connection pooler. Keep migration execution as a controlled release step, not on every web process start.

## Docker

`docker-compose.yml` provides a local PostgreSQL and app deployment. Set `POSTGRES_PASSWORD`, configure `.env` (including production Redis REST credentials, Twilio and Cloudinary), then:

```bash
docker compose up --build -d
```

For a first deployment, run `npx prisma migrate deploy` and `npm run db:seed` as a one-off release job with the same production environment. The app container is non-root and uses Next.js standalone output. For cloud production, place it behind a managed load balancer/WAF, use a managed database and managed Redis, and configure CDN caching for immutable static assets.

## E2E tests

The Playwright suite covers public discovery, unauthenticated role restrictions, a seeded parent login-to-enquiry flow, and Super Admin access. Configure test credentials and seed a disposable database:

```bash
SEED_ADMIN_MOBILE=9876543210 SEED_ADMIN_PASSWORD='CiAdminPassword123' \
SEED_TEST_PARENT_MOBILE=9876543211 SEED_TEST_PARENT_PASSWORD='CiParentPassword123' npm run db:seed
E2E_ADMIN_MOBILE=9876543210 E2E_ADMIN_PASSWORD='CiAdminPassword123' \
E2E_PARENT_MOBILE=9876543211 E2E_PARENT_PASSWORD='CiParentPassword123' npm run test:e2e
```

The test suite is present but was **not executed in the build environment used to create this archive**. Run it in CI against an isolated database before deployment. The included GitHub Actions workflow performs dependency installation, Prisma migration, seed, build and Playwright tests.

## Load testing and 10,000-user capacity

`tests/load.js` ramps from 0 to 10,000 virtual users and exercises homepage, reference-data, teacher search and optionally a teacher detail page. It defines p95/p99 latency and error-rate thresholds. It is a load-test plan, not a report of successful capacity.

Run against a production-like staging deployment using distributed load generators and realistic production-sized data:

```bash
BASE_URL=https://staging.example.com \
K6_CLASS_ID='<staging-class-id>' K6_SUBJECT_ID='<staging-subject-id>' \
K6_TEACHER_ID='<staging-teacher-id>' k6 run tests/load.js
```

A single generator/IP will hit per-IP rate limits and does not represent a geographically distributed 10,000-user population. Do not disable rate limiting to make a test pass; use distributed generators and record their source IP distribution. Measure p50/p95/p99 latency, throughput, error and 429 rates, CPU, memory, database connections, query latency, Redis saturation and recovery. Test search, login, registration, enquiry creation and admin actions separately. Only claim 10,000 concurrent-user support after the complete workload passes and the report is reviewed.

Current result: **NOT RUN**. No successful build, deployment, E2E run, security audit or load-test report is claimed from this environment.

## Production launch checklist — still required

- Install dependencies and run `prisma validate`, `prisma migrate deploy`, `npm run lint`, `npm run build` and `npm run test:e2e` in CI.
- Complete an independent security review and penetration test. Review rate-limit thresholds and trusted proxy headers for the chosen hosting provider.
- Configure WAF, DDoS protection, secrets manager, TLS, private DB access, least-privilege DB roles, automated encrypted backups and restore drills.
- Configure structured application logs, error reporting, uptime monitoring, alerts, database/Redis dashboards and on-call ownership.
- Configure SMS sender registration/DLT and test delivery, OTP abuse limits, cost controls and fallback/support procedure.
- Configure Cloudinary access/retention and validate image moderation/consent policy for tutor photographs.
- Add a production data retention/privacy policy, terms, parent consent and child-data handling process. Obtain appropriate legal review for applicable Indian privacy and child-safety obligations.
- Add any business-specific support/contact details and legal pages before public launch.
- Run full distributed load tests and retain signed test reports.

This repository is a significantly expanded application implementation, not a certification that an external service is deployed or production-safe. Deployment credentials, real SMS/image services, CI execution, independent security review and performance evidence are prerequisites to calling it production-ready.
