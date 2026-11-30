# Vaada — Your word matters. Vaada remembers.

**Product Category:** Multilingual conversational AI + informal agreement management

Vaada is a voice-first web application that lets people record, review, and mutually confirm everyday agreements — in their own language. Speak an agreement, review the extracted details, share a link with the other party, and get their confirmation. No legal jargon, no paperwork.

---

## Quick Start (Reviewers)

The entire stack starts with one command. No API keys required.

```bash
git clone https://github.com/heyvji/Vaada
cd vaada
docker-compose up --build
```

Open **http://localhost:3000** — the React frontend loads immediately.

- The backend API runs on **http://localhost:8000**
- Interactive API docs: **http://localhost:8000/docs**
- The database is initialised automatically on first start

> **No `.env` file needed.** The app starts fully without any keys. If `GEMINI_API_KEY` is not set, the AI extraction step returns a 503 and the frontend shows a blank editable form — all other features (auth, agreements, invitations, history) work normally.

---

## What the App Does

1. **Sign up / Sign in** — JWT-based authentication
2. **Record or type an agreement** — voice recording (browser mic) or plain text input
3. **AI extraction** — Gemini parses the transcript into structured fields (parties, amount, deadline, description)
4. **Review & edit** — user can correct any extracted field before saving
5. **Save agreement** — stored in PostgreSQL with a `pending_confirmation` status
6. **Share invitation** — a unique signed token link is generated for the second party
7. **Second-party confirmation** — recipient opens the link, reads the agreement, and confirms or rejects
8. **Agreement history** — dashboard lists all agreements with status badges
9. **Modification flow** — either party can propose changes; the other party reviews and accepts/rejects

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + TypeScript + Vite |
| Backend | Python 3.11 + FastAPI |
| Database | PostgreSQL 16 |
| ORM | SQLAlchemy |
| Auth | JWT (python-jose + bcrypt) |
| AI extraction | Google Gemini API |
| Speech-to-text | Faster Whisper (browser MediaRecorder → backend) |
| Container | Docker + Docker Compose |
| Frontend server | Nginx (serves built React app, proxies `/api/` to backend) |

---

## Project Structure

```
vaada/
├── docker-compose.yml          ← single command to start everything
├── .env.example                ← placeholder env vars (app starts without .env)
├── vaada-backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   └── app/
│       ├── main.py             ← FastAPI app, CORS, startup migrations
│       ├── database.py         ← SQLAlchemy engine + session
│       ├── security.py         ← JWT helpers
│       ├── routes/
│       │   ├── auth.py         ← POST /auth/signup, /auth/signin, GET /auth/me
│       │   ├── agreements.py   ← CRUD /agreements/
│       │   ├── ai.py           ← POST /ai/extract (Gemini)
│       │   ├── speech.py       ← POST /speech/transcribe (Whisper)
│       │   ├── invitations.py  ← create / retrieve / confirm invitations
│       │   └── reminders.py    ← reminder management
│       ├── services/           ← business logic layer
│       ├── schemas/            ← Pydantic request/response models
│       └── prompts/            ← Gemini prompt templates
└── vaada-frontend/
    ├── Dockerfile              ← Vite build → Nginx
    ├── nginx.conf              ← serves SPA, proxies /api/ → backend
    └── src/
        ├── App.tsx             ← screen router (no external router lib)
        ├── pages/              ← SignIn, SignUp, Dashboard, CreateAgreement,
        │                          ReviewAgreement, AgreementReceipt,
        │                          AgreementHistory, AgreementDetails,
        │                          ConfirmAgreement, ModificationReview
        ├── components/         ← VoiceRecorder, AgreementCard, AgreementStatus
        ├── services/           ← agreementService, authService, voiceService
        └── types/              ← TypeScript types
```

---

## Environment Variables

Copy `.env.example` to `.env` and fill in values to enable optional features.

```env
# Required only for AI extraction feature
GEMINI_API_KEY=your_gemini_api_key_here

# Auth token signing secrets (defaults are set in docker-compose for dev)
JWT_SECRET=replace_with_long_random_string
SHARE_TOKEN_SECRET=replace_with_long_random_string

# Frontend URL used in share links
FRONTEND_URL=http://localhost:3000

# Leave empty in Docker — nginx proxies /api/ to backend
VITE_API_URL=
```

The `docker-compose.yml` provides safe defaults for all secrets so the app starts without a `.env` file.

---

## API Endpoints

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/signup` | Register a new user |
| POST | `/auth/signin` | Sign in, receive JWT |
| GET | `/auth/me` | Get current user from token |

### Agreements
| Method | Endpoint | Description |
|---|---|---|
| POST | `/agreements/` | Create an agreement |
| GET | `/agreements/` | List all agreements |
| GET | `/agreements/{id}` | Get agreement by ID |
| PATCH | `/agreements/{id}` | Update agreement fields |

### AI & Speech
| Method | Endpoint | Description |
|---|---|---|
| POST | `/ai/extract` | Extract structured details from transcript (requires `GEMINI_API_KEY`) |
| POST | `/speech/transcribe` | Transcribe audio file to text |

### Invitations
| Method | Endpoint | Description |
|---|---|---|
| POST | `/invitations/` | Create invitation token for an agreement |
| GET | `/invitations/{token}` | Retrieve agreement via token |
| POST | `/invitations/confirm` | Submit confirmation or rejection |

### Reminders
| Method | Endpoint | Description |
|---|---|---|
| POST | `/reminders/` | Create a reminder |
| GET | `/reminders/{agreement_id}` | Get reminders for an agreement |

---

## Database Schema

Five tables, auto-created on startup via idempotent migrations in `main.py`:

- `users` — name, email, hashed password, language preference
- `agreements` — parties, description, amount, deadline, transcript, status
- `invitations` — signed token, expiry, status (pending / confirmed / rejected)
- `agreement_confirmations` — who confirmed and when
- `reminders` — scheduled reminders linked to agreements

---

## Agreement Lifecycle

```
pending_confirmation
       ↓
   confirmed  ──or──  rejected
       ↓
   completed
       (may also be: cancelled | disputed | modified)
```

---

## Supported Languages

Designed and tested for: English, Hindi, Kannada, Hinglish, Kanglish.

---

## Development Status

| Feature | Status |
|---|---|
| User authentication (JWT) | ✅ Working |
| Agreement creation & storage | ✅ Working |
| Agreement retrieval & history | ✅ Working |
| Agreement update | ✅ Working |
| Invitation creation & token | ✅ Working |
| Second-party confirmation flow | ✅ Working |
| Modification proposal & review | ✅ Working |
| AI extraction (Gemini) | ✅ Working (requires API key) |
| Speech transcription (Whisper) | ✅ Implemented, testing ongoing |
| Reminder scheduling | 🔧 In development |
| End-to-end tests | 🔧 Pending |

---

## Local Development (without Docker)

```bash
# Backend
cd vaada-backend
python -m venv venv
.\venv\Scripts\Activate.ps1        # Windows
pip install -r requirements.txt
# Set DATABASE_URL in .env, then:
python -m uvicorn app.main:app --reload
# → http://127.0.0.1:8000

# Frontend
cd vaada-frontend
npm install
npm run dev
# → http://localhost:5173
```

---

## Important Note

Vaada records mutual understanding of everyday agreements. It is **not** a legal contract platform and does not provide legal advice.

---

**Project:** Vaada | **Stack:** React + FastAPI + PostgreSQL | **Status:** Prototype — active development
