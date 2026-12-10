<div align="center">

  # Aura

  **AI-Powered Brand Sentiment Analysis & Monitoring Platform**

  [![Python](https://img.shields.io/badge/Python-3.10%2B-blue.svg)](https://www.python.org/)
  [![FastAPI](https://img.shields.io/badge/FastAPI-0.100%2B-00a393.svg)](https://fastapi.tiangolo.com)
  [![React](https://img.shields.io/badge/React-18.x-61dafb.svg)](https://reactjs.org/)
  [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
</div>

---

## Demo

![Aura Platform Demo](docs/demo.gif)

*Live sentiment analytics, aspect breakdowns, emotion tracking, competitor comparison, and AI strategy workflows.*

Aura tracks brand mentions across Reddit (via Tavily Search), YouTube, NewsAPI, and RSS feeds, analyzing sentiment, emotions, sarcasm, and product aspects in real time.

---

## Overview

**What is it?**  
Aura is an intelligent Brand Sentiment Analysis platform designed to give businesses real-time visibility into how their brand is perceived across the web.

**Why was it built?**  
In fast-moving online channels, brand reputation can shift within minutes. Aura automates data collection, NLP scoring, and trend alerting so teams can respond early to emerging feedback.

**What problem does it solve?**  
Instead of manually tracking comments, threads, and articles across multiple platforms, Aura aggregates mentions automatically, runs aspect-level and emotional NLP analysis, and surfaces actionable insights in a single React dashboard.

---

## Features

- **Multi-Source & Selective Scraping**: Collects mentions from Reddit (via **Tavily Search API**), YouTube Data API, NewsAPI, and RSS feeds, with support for running all enabled streams or testing individual sources (such as Reddit alone) on demand.
- **AI Sentiment, Emotion, Sarcasm & ABSA**: Uses **Groq API (`openai/gpt-oss-20b`)** with batched worker inference and automatic **VADER / local lexicon fallbacks** for fast, resilient scoring.
- **Real-Time Dashboard & Model Playground**: Interactive React + Recharts analytics alongside an in-app playground to test sentiment, emotion, sarcasm, and aspect predictions on custom text.
- **Volatility Alerts & AI Strategy**: Statistical rolling-baseline spike detection generates alerts paired with AI-authored tactical PR and brand-health recommendations.
- **Secure Authentication**: Google OAuth and Email OTP login backed by **PyJWT** session tokens.
- **Production-Ready API**: FastAPI backend with Swagger UI, SQLAlchemy ORM, and PostgreSQL (Supabase).

### NLP Engine Evolution (Hugging Face to Groq)

Aura was originally built using the **Hugging Face Inference API** free tier (`cardiffnlp/twitter-roberta-base-sentiment-latest`, `j-hartmann/emotion-english-roberta-large`, `cardiffnlp/twitter-roberta-base-irony`, and `meta-llama/Meta-Llama-3-8B-Instruct`). After Hugging Face discontinued free-tier inference credits, the NLP pipeline was migrated to **Groq (`openai/gpt-oss-20b`)** via a unified client (`backend/nlp/groq_client.py`) that batches 10 reviews per structured JSON request and falls back seamlessly to local **VADER** and lexicon heuristics if an API limit is hit.

---

## Architecture

```mermaid
graph TD;
    subgraph Data Sources
        R["Reddit (Tavily Search API)"]
        Y["YouTube Data API"]
        N["NewsAPI"]
        RSS["RSS Feeds"]
    end

    subgraph Backend - FastAPI
        Scraping["Selective / Multi-Source Scrapers"]
        DB[("PostgreSQL (Supabase)")]
        Worker["Batched NLP Worker (Groq gpt-oss-20b + VADER Fallback)"]
        API["RESTful API (PyJWT + Google Auth)"]
    end

    subgraph Frontend - React
        Auth["Google OAuth & Email OTP"]
        Dash["Analytics Dashboard"]
    end

    R --> Scraping
    Y --> Scraping
    N --> Scraping
    RSS --> Scraping

    Scraping --> DB
    Worker <-->|Analyzes text & updates scores| DB
    API <-->|Serves insights| DB

    Auth --> Dash
    Dash <-->|Fetches metrics| API
```

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React, Vite, Recharts, Lucide React, Google OAuth |
| **Backend** | Python, FastAPI, SQLAlchemy |
| **AI / NLP** | Groq API (`openai/gpt-oss-20b`, migrated from Hugging Face free Inference API), VADER Sentiment, spaCy |
| **Database** | PostgreSQL (Supabase) / SQLite |
| **Scraping** | Tavily Search API (Reddit), YouTube Data API, NewsAPI, RSS (`feedparser`) |
| **Authentication** | PyJWT, Google Identity Services & Email OTP |

---

## Folder Structure

```text
Aura
│
├── docs/                  # Documentation and demo assets (demo.gif)
│
├── backend/               # FastAPI application
│   ├── alembic/           # Database migrations
│   ├── nlp/               # Groq client (openai/gpt-oss-20b), VADER fallback, ABSA, alerts
│   ├── routers/           # API endpoints (auth, brands, selective collection)
│   ├── scrapers/          # Data extraction modules (Tavily Reddit, YouTube, NewsAPI, RSS)
│   ├── auth.py            # PyJWT & user session verification
│   ├── main.py            # Entry point
│   ├── models.py          # SQLAlchemy models
│   └── requirements.txt   # Python dependencies
│
├── frontend/              # React application
│   ├── src/               # React components, pages, styles
│   ├── vercel.json        # SPA rewrite & COOP headers for production
│   ├── package.json       # Node dependencies
│   └── vite.config.js     # Vite configuration
│
└── README.md              # Project documentation
```

---

## Installation

### 1. Clone the Repository
```bash
git clone https://github.com/Kikic-code/Aura.git
cd Aura
```

### 2. Backend Setup
```bash
cd backend
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

python -m pip install -r requirements.txt
```

### 3. Frontend Setup
```bash
cd ../frontend
npm install
```

---

## Environment Variables

Create `.env` files in both the `backend` and `frontend` directories.

**Backend (`backend/.env`)**
```ini
DATABASE_URL=postgresql://postgres.<project-ref>:password@aws-0-<region>.pooler.supabase.com:5432/postgres
SECRET_KEY=your_jwt_secret_key
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-20b # Optional default
TVLY_API_KEY=your_tavily_api_key # Used for Reddit search
YOUTUBE_API_KEY=your_key
NEWS_API_KEY=your_key
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
CORS_ORIGINS=http://localhost:5173
```

**Frontend (`frontend/.env`)**
```ini
VITE_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
VITE_API_BASE_URL=http://localhost:8000
```
*Never commit real keys. Refer to `.env.example` in each folder.*

---

## Usage

### Start the Backend Server
```bash
cd backend
python -m uvicorn main:app --reload
```
The API will be available at `http://localhost:8000`.

### Start the Frontend
```bash
cd frontend
npm run dev
```
Visit `http://localhost:5173` in your browser.

---

## API Documentation

Once the backend is running, interactive API docs are available at:

- **Swagger UI**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **ReDoc**: [http://localhost:8000/redoc](http://localhost:8000/redoc)

---

## Roadmap

- [x] Multi-source & selective data scraping (Tavily Reddit, YouTube, NewsAPI, RSS)
- [x] Migration from Hugging Face free Inference API to Groq (`openai/gpt-oss-20b`) with batched processing & VADER fallback
- [x] Aspect-based Sentiment Analysis (ABSA) & sarcasm detection playground
- [x] React dashboard with interactive charts & AI crisis strategy suggestions
- [x] Competitor comparison view
- [ ] Export reports to PDF/CSV
- [ ] Automated Slack/Email alerts for sentiment drops

---

## Contributing

We use **[Conventional Commits](https://www.conventionalcommits.org/)** for commit messages (`<type>[optional scope]: <description>`, e.g., `feat(auth): add google oauth login`).

1. **Fork** the repository
2. **Create a branch** (`git checkout -b feature/AmazingFeature`)
3. **Commit your changes** (`git commit -m 'feat: add some AmazingFeature'`)
4. **Push to the branch** (`git push origin feature/AmazingFeature`)
5. **Open a Pull Request**

---

## Deployment

**Database (Supabase PostgreSQL):**
- Use the Supabase **Session pooler** URI (`postgresql://...`) for IPv4 compatibility with SQLAlchemy and `psycopg2`.

**Backend (Render / Railway):**
- Deploy `backend/` as a persistent Python web service (`uvicorn main:app --host 0.0.0.0 --port $PORT`) so background NLP worker threads complete uninterrupted.
- Configure all environment variables from `backend/.env` and set `CORS_ORIGINS` to your deployed frontend URL.

**Frontend (Vercel / Netlify):**
- Deploy `frontend/` with `npm run build` (`dist/`).
- `frontend/vercel.json` is included for SPA `BrowserRouter` rewrites and `Cross-Origin-Opener-Policy` headers required by Google OAuth popups.
- Set `VITE_API_BASE_URL` to your deployed backend URL and register your production domain in Google Cloud Console's Authorized JavaScript origins.

---

## FAQ

**Does Aura store my data?**  
Aura stores fetched mentions, sentiment scores, aspect breakdowns, and alerts in your configured PostgreSQL or SQLite database.

**Which platforms does it track?**  
Reddit (via Tavily Search), YouTube, NewsAPI, and general RSS feeds.

**Do I need my own API keys?**  
Yes. You need API keys for Groq (NLP inference), Tavily (Reddit search), YouTube, NewsAPI, and Google OAuth.

---

## License

Distributed under the MIT License. See `LICENSE` for more information.

---

## Acknowledgements

- [FastAPI](https://fastapi.tiangolo.com/)
- [React](https://reactjs.org/)
- [Groq](https://groq.com/) (`openai/gpt-oss-20b` inference)
- [Hugging Face](https://huggingface.co/) (initial free-tier RoBERTa & Llama inference architecture)
- [Tavily](https://tavily.com/) (Reddit search indexing)
- [Supabase](https://supabase.com/) (managed PostgreSQL)
- [Recharts](https://recharts.org/)
