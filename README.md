# 🤖 AI-Powered Resume Screener

An intelligent full-stack application that analyzes resume PDFs against job descriptions using OpenAI GPT-4o-mini. Features keyword matching, skill gap analysis, candidate scoring, and a beautiful analytics dashboard.

## ✨ Features

- **AI Resume Scoring** — GPT-4o-mini analyzes each resume holistically (0–100 score)
- **Multi-Dimension Scoring** — Separate scores for Skills, Experience, Education, and Keywords
- **Keyword Matching** — Exact match of required skills against resume text
- **Skill Gap Analysis** — Identifies missing skills per candidate
- **Batch Upload** — Analyze up to 10 resumes simultaneously
- **Candidate Ranking** — Auto-sorted leaderboard with hire recommendations
- **Session History** — All past analyses saved and browsable
- **Analytics Dashboard** — Score distributions, skill demand charts, recent sessions

## 🚀 Tech Stack

| Layer     | Technology                             |
|-----------|----------------------------------------|
| Backend   | Python · FastAPI · Uvicorn             |
| AI/LLM    | OpenAI GPT-4o-mini (primary)           |
| PDF Parse | pdfplumber · PyPDF2                    |
| Frontend  | React · Vite · React Router            |
| Charts    | Recharts (Bar, Radar, Pie)             |
| Styling   | Vanilla CSS (dark mode, glassmorphism) |
| Storage   | JSON file-based (zero setup)           |

## 📋 Prerequisites

- Python 3.10+
- Node.js 18+
- OpenAI API key (get one at [platform.openai.com](https://platform.openai.com/api-keys))

## ⚡ Quick Start

### 1. Backend Setup

```bash
cd backend

# Install dependencies
pip install -r requirements.txt

# Configure API key
cp .env.example .env
# Edit .env and set OPENAI_API_KEY=your-key-here

# Start the API server
python main.py
# → Server running at http://localhost:8000
```

### 2. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start the dev server
npm run dev
# → App running at http://localhost:5173
```

### 3. Open the App

Navigate to **http://localhost:5173** in your browser.

## 🔑 API Key Setup

Edit `backend/.env`:

```env
OPENAI_API_KEY=sk-...your-key-here...
ANTHROPIC_API_KEY=   # Optional, leave blank
```

> **Note:** If no API key is set, the system falls back to keyword-based scoring automatically.

## 📁 Project Structure

```
Ai Powered Resume Screener/
├── backend/
│   ├── main.py                 # FastAPI application
│   ├── requirements.txt
│   ├── .env                    # Your API keys (git-ignored)
│   ├── .env.example
│   ├── models/
│   │   └── schemas.py          # Pydantic models
│   ├── services/
│   │   ├── llm_service.py      # OpenAI/Claude integration
│   │   ├── pdf_parser.py       # PDF text extraction
│   │   └── keyword_service.py  # Keyword & skill gap logic
│   └── database/
│       └── storage.py          # JSON file storage
└── frontend/
    └── src/
        ├── App.jsx
        ├── api.js              # Axios client
        ├── pages/
        │   ├── Dashboard.jsx   # Analytics dashboard
        │   ├── Analyze.jsx     # Upload & analyze form
        │   ├── Results.jsx     # Scored candidate list
        │   └── History.jsx     # Past sessions
        └── components/
            ├── Sidebar.jsx
            └── Toast.jsx
```

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/analyze` | Analyze resumes (multipart/form-data) |
| `GET` | `/api/sessions` | List all past sessions |
| `GET` | `/api/sessions/{id}` | Get session detail |
| `DELETE` | `/api/sessions/{id}` | Delete a session |
| `GET` | `/api/dashboard/stats` | Dashboard statistics |
| `GET` | `/api/health` | Health check |

## 🔒 .gitignore Recommendation

Add these to your `.gitignore`:
```
backend/.env
backend/data/
frontend/node_modules/
frontend/dist/
__pycache__/
*.pyc
```
