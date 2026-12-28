# Ananya's Room

A full-stack personal productivity and task management application.

> **Current stage:** Initial project scaffold only. No application pages, dashboard UI, or Supabase connections have been added yet.

## Tech Stack

- **Frontend:** React, Vite, TypeScript, Tailwind CSS (v4), Custom CSS
- **Backend:** Python, FastAPI, SQLAlchemy, Alembic, Pydantic Settings
- **Database & Services (planned):** Supabase PostgreSQL, Supabase Auth, Supabase Storage
- **Deployment (planned):** Vercel (frontend), Render (backend)

## Project Structure

```text
ananyas-room/
├── design-references/      # Original Main.html and Main.webp design files (do not modify)
├── frontend/               # React + Vite + TypeScript + Tailwind CSS app
│   ├── public/             # Static assets served directly
│   └── src/
│       ├── styles/
│       │   └── custom.css  # Custom CSS (design tokens & custom rules go here later)
│       ├── App.tsx         # Minimal placeholder root component
│       ├── index.css       # Tailwind CSS + custom CSS entrypoint
│       ├── main.tsx        # React entrypoint
│       └── vite-env.d.ts   # Vite TypeScript client types
├── backend/                # Python FastAPI service
│   ├── app/
│   │   ├── api/            # Route handlers (currently health check only)
│   │   ├── core/           # Configuration & settings
│   │   ├── models/         # SQLAlchemy ORM models (added in later stage)
│   │   ├── schemas/        # Pydantic request/response schemas (added in later stage)
│   │   ├── services/       # Business logic layer (added in later stage)
│   │   └── main.py         # FastAPI application entrypoint
│   └── requirements.txt    # Initial Python dependencies
├── docs/                   # Project documentation
├── .gitignore
└── README.md
```

## Prerequisites

- Node.js (v20+ recommended) and npm
- Python 3.12+
- Git

## Local Setup

### 1. Frontend

```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```

Frontend runs at `http://localhost:5173`.

### 2. Backend

```powershell
cd backend
Copy-Item .env.example .env
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Backend runs at `http://localhost:8000`.
- Root check: `http://localhost:8000/`
- Health check: `http://localhost:8000/api/health`
- Interactive API docs (Swagger): `http://localhost:8000/docs`

> On macOS/Linux, activate the virtual environment with `source .venv/bin/activate` and copy `.env.example` with `cp .env.example .env`.

## Manual Steps Before Next Stage

1. Place your exact original `Main.html` and `Main.webp` files inside `design-references/` without modifying them.
2. Copy `.env.example` to `.env` in both `frontend/` and `backend/` (leave Supabase fields empty until the Supabase integration stage).
3. Supabase driver/SDK packages and `alembic init` will be configured when connecting Supabase PostgreSQL in a later stage.
