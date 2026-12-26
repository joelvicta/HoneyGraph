# HoneyGraph — TN Police Hackathon 2026 Prototype

**HoneyGraph** is a full-stack cyber-forensics lead triage prototype built for **TN Police Hackathon 2026**. It demonstrates how simulated decoy telemetry, synthetic evidence records, and graph-linked investigative hypotheses can be reviewed by human analysts.

> **IMPORTANT DISCLAIMER (Simulated Mode):**
> All case data, environments, events, evidence records, and graph leads are **100% FICTIONAL and UNVERIFIED**. Direct observations are separated from analytical hypotheses, and suggested connections must **never** be treated as proof of identity. This prototype performs **no** live honeypot deployment, **no** network monitoring, **no** collection of real personal information, and **no** external AI profiling.

---

## Project Structure

```text
├── backend/
│   ├── app/
│   │   ├── main.py         # FastAPI application & REST API routes
│   │   ├── models.py       # SQLAlchemy ORM models (SQLite)
│   │   ├── schemas.py      # Pydantic v2 request/response validation
│   │   ├── seed.py         # Fictional TNPH-2026-DEMO-01 seed dataset
│   │   └── database.py     # SQLite engine & session management
│   ├── tests/
│   │   └── test_api.py     # Pytest suite for API routes, persistence & reset
│   └── requirements.txt    # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── GraphExplorer.tsx  # Cytoscape.js graph + supporting records panel
│   │   ├── api.ts          # Typed backend API client
│   │   ├── types.ts        # TypeScript interfaces
│   │   ├── App.tsx         # Dashboard screens, filters, review & report export
│   │   └── styles.css      # Dark forensics UI theme
│   ├── package.json
│   └── vite.config.ts      # Dev server proxy (/api -> http://127.0.0.1:8000)
└── README.md
```

---

## Windows Setup & Startup Instructions

### Prerequisites
- **Python 3.11+** (tested on Python 3.14)
- **Node.js 20+** and **npm** (or `pnpm`)

### 1. Backend Setup (FastAPI + SQLite)

Open a PowerShell terminal in the project root:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Start the backend server (automatically creates `honeygraph.db` and seeds fictional data on first launch):

```powershell
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

The API will be available at `http://127.0.0.1:8000` (interactive docs at `http://127.0.0.1:8000/docs`).

### 2. Frontend Setup (React + TypeScript + Vite + Cytoscape.js)

Open a second PowerShell terminal in the project root:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. Vite proxies all `/api/*` requests to `http://127.0.0.1:8000`.

---

## Running Tests

### Backend Tests (Pytest)

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest tests\test_api.py -v
```

### Frontend Typecheck & Production Build

```powershell
cd frontend
npm run typecheck
npm run build
```

---

## API Endpoints

| Method | Route | Description |
| --- | --- | --- |
| `GET` | `/api/dashboard` | Active fictional case summary, lead triage counts, recent events & decisions |
| `GET` | `/api/environments` | Simulated local demo environments |
| `GET` | `/api/events` | Search (`q`) and filter (`severity`, `event_type`, `environment_id`) sample events |
| `GET` | `/api/evidence` | Searchable fictional, unverified evidence records |
| `GET` | `/api/graph` | Cytoscape.js nodes and edges with supporting evidence records |
| `GET` | `/api/leads` | Fictional leads with direct observations, hypotheses, and review history |
| `POST` | `/api/leads/{id}/review` | Submit a validated `confirm`, `dismiss`, or `defer` decision (persisted in SQLite) |
| `GET` | `/api/cases/{id}/report` | Full case report JSON including persisted review decisions |
| `POST` | `/api/demo/reset` | Resets fictional demo data (restricted to localhost / local demo environment) |
