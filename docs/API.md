# FasalProof REST API Documentation

Base URL: `http://localhost:5000/api` (or `/api` via Vite/Nginx proxy).

## Authentication
Protected endpoints require `Authorization: Bearer <token>`.

### `POST /api/auth/demo-login`
Authenticate as Demo Farmer or via simulated hackathon OTP (no real SMS sent).
- **Body (`demo_farmer`)**: `{ "mode": "demo_farmer", "language": "ta" }`
- **Body (`simulated_otp`)**: `{ "mode": "simulated_otp", "mobile": "9443123456", "otp": "123456", "name": "Muthuvel", "role": "farmer", "language": "ta" }`
- **Response**: `{ "token", "user", "auth_mode", "notice" }`

### `GET /api/users/me` & `PUT /api/users/me`
Fetch or update current user's `name`, `role` (`farmer`, `family_member`, `krishi_sakhi`), and `language` (`ta`, `en`).

## Voice NLU
### `POST /api/voice/parse`
Deterministic Tamil, Tanglish, and English extraction.
- **Body**: `{ "text": "நேத்து night heavy rain, என் paddy ரெண்டு acre போச்சு." }`
- **Response**: `{ "intent", "extracted", "raw_text" }`

## Reports & Completeness
- `POST /api/reports` — Create draft report (logs `REPORT_INITIATED` timeline event)
- `GET /api/reports?search=&status=&crop=&sort=` — List user's own reports
- `GET /api/reports/:id` — Get report with evidence, timeline, submissions, completeness (ownership enforced)
- `PUT /api/reports/:id` — Update report fields; supports `base_updated_at` conflict detection (`409 SYNC_CONFLICT`)
- `POST /api/reports/:id/validate` — Run 9-point completeness engine & log `EVIDENCE_VERIFIED`
- `POST /api/reports/:id/generate` — Finalize structured report (`READY_FOR_REPORTING`) if mandatory checks pass
- `GET /api/reports/:id/pdf` — Download A4 ReportLab PDF summary

## Evidence
- `POST /api/reports/:id/evidence` — Multipart upload (`category`: `wide|closeup|boundary`, `file`, optional `latitude`, `longitude`, `captured_at`). Validates magic bytes (`JPEG/PNG/WebP`) and computes SHA-256.
- `GET /api/reports/:id/evidence` — List evidence metadata
- `DELETE /api/reports/:id/evidence/:evidenceId` — Remove evidence for retake
- `GET /api/evidence/file/:filename` — Serve stored photograph securely

## Submission Guidance & Timeline
- `POST /api/reports/:id/submission-attempt` — Record attempt (`SUBMISSION_ATTEMPTED`)
- `POST /api/reports/:id/acknowledgement` — Record farmer-entered ticket (`ACKNOWLEDGED`, marked unverified)
- `GET /api/reports/:id/timeline` — Chronological `TimelineEvents` list

## Dashboard & Health
- `GET /api/dashboard/stats` — Real DB aggregates + recent reports
- `GET /api/health` — `{ "status": "ok", "service": "fasalproof-backend", "ai_mode": "deterministic_rule_based" }`
