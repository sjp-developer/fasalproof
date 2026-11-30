# FasalProof — Every Crop Loss Deserves Proof

**Tagline:** *Every Crop Loss Deserves Proof.*  
**Tamil:** *உங்கள் குரல். உங்கள் ஆதாரம். உங்கள் உரிமை.*

FasalProof is a voice-first agritech documentation platform designed for Indian farmers (starting with Tamil Nadu) to capture crop-loss details in Tamil, Tanglish, or English, organize photographic & GPS evidence, verify completeness before submission, generate structured PDF reports, guide official 14447 / app reporting, and preserve a chronological Proof Timeline—even offline.

---

## Architecture Overview

- **Frontend (`frontend/`)**: React 18, TypeScript, Vite, Tailwind CSS, React Router v6, Lucide React, IndexedDB offline draft & sync queue (`src/services/offlineDb.ts`), browser `SpeechRecognition` (`ta-IN` / `en-IN`) + `SpeechSynthesis` + deterministic state machine (`src/services/voiceStateMachine.ts`).
- **Backend (`backend/`)**: Python Flask 3, SQLAlchemy + SQLite (`fasalproof.db`), deterministic Tamil/Tanglish/English NLU parser (`app/services/nlu_service.py`) behind an optional AI enhancer interface, 9-point evidence completeness engine (`app/services/validation_service.py`), ReportLab PDF generator (`app/services/pdf_service.py`), secure file uploads with magic-byte & SHA-256 hashing.
- **Zero Paid API Key Requirement**: Runs completely offline/locally with zero OpenAI, Gemini, or paid speech API keys.

```
fasalproof/
├── backend/
│   ├── app/
│   │   ├── config.py
│   │   ├── models.py
│   │   ├── repositories/report_repo.py
│   │   ├── routes/
│   │   └── services/ (auth, nlu, validation, pdf, seed)
│   ├── seed_assets/
│   ├── Dockerfile
│   ├── requirements.txt
│   └── wsgi.py
├── frontend/
│   ├── public/images/
│   ├── src/
│   │   ├── components/
│   │   ├── context/AppContext.tsx
│   │   ├── i18n/translations.ts
│   │   ├── pages/ (15 connected routes)
│   │   ├── services/ (api, offlineDb, speech, voiceStateMachine, localValidation)
│   │   └── test/
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── tests/
│   ├── test_backend.py
│   └── test_e2e_journey.py
├── docs/API.md
├── docker-compose.yml
└── .env.example
```

---

## Quick Start (Docker Compose)

Start both backend (Flask + SQLite volume + uploads volume) and frontend (Nginx + Vite production build) with one command—no API keys needed:

```bash
docker compose up --build
```

- Frontend: http://localhost:3000
- Backend API & Healthcheck: http://localhost:5000/api/health

---

## Environment Variables & API Keys

**No paid API keys are required to start or use FasalProof.** The application runs with a deterministic Tamil/Tanglish/English NLU engine, 9-point completeness validator, SQLite persistence, and optional free neural TTS (`edge-tts`) out of the box.

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `FLASK_ENV` | No | `development` (`production` in Docker) | Flask runtime mode |
| `PORT` | No | `5000` | Backend HTTP port |
| `SECRET_KEY` | No | Auto-generated runtime secret | HMAC token signing secret (never hardcoded; auto-persisted if unset) |
| `DATABASE_URL` | No | `sqlite:///fasalproof.db` | SQLAlchemy DB URI (`sqlite:////app/data/fasalproof.db` in Docker) |
| `UPLOAD_FOLDER` | No | `uploads` | Directory for uploaded evidence photographs |
| `MAX_CONTENT_LENGTH_MB` | No | `10` | Maximum image upload size in MB |
| `CORS_ORIGINS` | No | `http://localhost:5173,...` | Allowed frontend origins for `/api/*` |
| `AI_PROVIDER` | No | `none` | Optional AI enhancer toggle (`none` = deterministic rule engine) |
| `OPENAI_API_KEY` | No | Unset | Optional external LLM key (not required; unused by default) |
| `GEMINI_API_KEY` | No | Unset | Optional external LLM key (not required; unused by default) |
| `VITE_API_BASE_URL` | No | `http://localhost:5000/api` (`/api` in Docker) | Frontend API base URL |

See [.env.example](.env.example) for a copyable template.

---

## Local Development Setup

### 1. Backend (Flask)

```bash
cd backend
pip install -r requirements.txt
python wsgi.py
```

Backend starts on `http://localhost:5000` and automatically initializes SQLite (`fasalproof.db`) and seeds the Demonstration Mode sample record.

### 2. Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Frontend starts on `http://localhost:5173` and proxies `/api/*` to `http://127.0.0.1:5000`.

---

## Hackathon Demo Credentials & Separation

- **One-Click Demo Login**: Click **Sign in as Demo Farmer** on `/login` (or **Launch Judge Demo** on `/`).
  - **Farmer**: `Demo Farmer` (`+91 9876543210`)
  - **Sample Record**: `FP-DEMO-TVR01` — Paddy, 2 acres, Heavy rainfall in Thiruvaiyaru, Thanjavur (Tamil Nadu), preloaded with 3 sample field photographs and timeline events.
- **Simulated OTP Login**: Enter any valid 10-digit Indian mobile number (other than `9876543210`) and any 6-digit OTP (e.g. `123456`). Simulated OTP is clearly labelled as a prototype convenience without real SMS or government KYC verification, and private user records remain strictly separated from demo records.

---

## Running Tests

### Backend + End-to-End Persistence Tests (Pytest)

```bash
pytest tests/ -v
```

### Frontend Unit, Voice State Machine & UI Flow Tests (Vitest)

```bash
cd frontend
npm test
npm run build
```

---

## API Reference

See [docs/API.md](docs/API.md) for the complete REST endpoint specification.
