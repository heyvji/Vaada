# Vaada
Your word matters. Vaada remembers. Product Category - Multilingual conversational AI + informal agreement management.
# Vaada Backend

**Vaada** is a voice-first agreement recording application designed to help people record, review, and confirm everyday agreements in a simple and accessible way.

Users can speak an agreement in their preferred language, convert speech into text, extract important agreement details, and share the record with another party for confirmation.

Vaada is intended to create a mutual record of understanding, not a legal contract.

---

## Features

- Voice-based agreement input
- Speech-to-text transcription using Faster Whisper
- AI-powered agreement detail extraction using Google Gemini
- Agreement creation and storage
- Agreement retrieval by ID
- Agreement history
- Agreement updates
- Invitation generation for second-party confirmation
- Reminder management (under development)
- PostgreSQL database integration
- REST API built with FastAPI

## Technology Stack

| Technology | Purpose |
|---|---|
| Python | Backend programming language |
| FastAPI | REST API framework |
| PostgreSQL | Database |
| SQLAlchemy | Database interaction |
| Faster Whisper | Speech transcription |
| Google Gemini | Agreement detail extraction |
| Pydantic | Data validation |
| Uvicorn | ASGI server |

## Supported Languages

The application is designed to support:

- English
- Hindi
- Kannada
- Hinglish
- Kanglish

Language support and accuracy are currently being tested.

## Project Structure

```text
vaada-backend/
├── app/
│   ├── routes/
│   │   ├── speech.py
│   │   ├── ai.py
│   │   ├── agreements.py
│   │   ├── invitations.py
│   │   └── reminders.py
│   ├── services/
│   │   ├── speech_service.py
│   │   ├── ai_service.py
│   │   ├── agreement_service.py
│   │   └── notification_service.py
│   ├── schemas/
│   │   ├── agreement.py
│   │   └── user.py
│   ├── database.py
│   ├── security.py
│   └── main.py
├── database/
│   └── schema.sql
├── requirements.txt
├── .env
└── README.md
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone <repository-url>
cd vaada-backend
```

### 2. Create a virtual environment

```bash
python -m venv venv
```

### 3. Activate the virtual environment

**Windows PowerShell:**

```powershell
.\venv\Scripts\Activate.ps1
```

### 4. Install dependencies

```bash
python -m pip install -r requirements.txt
```

### 5. Configure environment variables

Create a `.env` file in the backend root directory.

```env
DATABASE_URL=your_postgresql_connection_string

GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=your_gemini_model

FRONTEND_URL=http://localhost:5173
```

Do not commit your `.env` file or expose API keys and database credentials.

### 6. Initialize the database

Create the PostgreSQL database and execute the SQL statements from:

```text
database/schema.sql
```

### 7. Run the backend server

```bash
python -m uvicorn app.main:app --reload
```

The server runs at:

```text
http://127.0.0.1:8000
```

## API Documentation

FastAPI automatically provides interactive API documentation.

**Swagger UI:**

```text
http://127.0.0.1:8000/docs
```

**ReDoc:**

```text
http://127.0.0.1:8000/redoc
```

## API Endpoints

### Agreements

| Method | Endpoint | Description |
|---|---|---|
| POST | `/agreements/` | Create an agreement |
| GET | `/agreements/{agreement_id}` | Retrieve an agreement |
| GET | `/agreements/` | Retrieve agreement history |
| PATCH | `/agreements/{agreement_id}` | Update agreement details |

### Speech

| Method | Endpoint | Description |
|---|---|---|
| POST | `/speech/transcribe` | Transcribe uploaded audio |

### AI Extraction

| Method | Endpoint | Description |
|---|---|---|
| POST | `/ai/extract` | Extract structured agreement details from transcript |

### Invitations

| Method | Endpoint | Description |
|---|---|---|
| POST | `/invitations/` | Create an invitation |
| GET | `/invitations/{token}` | Retrieve agreement using invitation token |
| POST | `/invitations/confirm` | Submit confirmation or rejection |

### Reminders

| Method | Endpoint | Description |
|---|---|---|
| POST | `/reminders/` | Create a reminder |
| GET | `/reminders/{agreement_id}` | Retrieve reminders for an agreement |

## Database

Vaada currently uses PostgreSQL with the following main tables:

- `users`
- `agreements`
- `invitations`
- `reminders`
- `agreement_confirmations`

The database stores agreement details, status, invitation tokens, reminders, and confirmation records.

## Development Status

| Component | Status |
|---|---|
| FastAPI setup | Implemented |
| PostgreSQL connection | Working |
| Agreement creation | Tested |
| Agreement retrieval | Tested |
| Agreement history | Tested |
| Agreement update | Tested |
| Speech transcription | Implemented, testing ongoing |
| Gemini extraction | Implemented, reliability testing pending |
| Invitation creation | Tested |
| Invitation retrieval | Testing pending |
| Second-party confirmation | In development |
| Reminders | In development |
| Frontend integration | In progress |
| End-to-end testing | Pending |

## Agreement Lifecycle

```text
Draft
  ↓
Awaiting Confirmation
  ↓
Confirmed
  ↓
Completed
```

Agreements may also be rejected, cancelled, modified, or disputed depending on the interaction.

## Important Note

Vaada is designed to help parties record and confirm their mutual understanding of everyday agreements. It is not intended to replace formal legal contracts or professional legal advice.

## Security

- API keys and database credentials are stored in environment variables.
- Invitation links use unique tokens.
- Agreement details should be reviewed by participants before confirmation.
- The application is designed around transparent, mutual confirmation.

## Future Improvements

- Complete secure invitation confirmation flow
- Improve AI extraction reliability
- Complete reminder scheduling and delivery
- Integrate frontend with backend APIs
- Add authentication and participant identity verification
- Improve multilingual transcription accuracy
- Add comprehensive automated tests

---

**Project:** Vaada  
**Backend:** FastAPI + PostgreSQL  
**Status:** Prototype under active development
