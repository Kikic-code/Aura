<div align="center">

  # Aura

  **AI-Powered Brand Sentiment Analysis & Monitoring Platform**

  [![Python](https://img.shields.io/badge/Python-3.10%2B-blue.svg)](https://www.python.org/)
  [![FastAPI](https://img.shields.io/badge/FastAPI-0.100%2B-00a393.svg)](https://fastapi.tiangolo.com)
  [![React](https://img.shields.io/badge/React-18.x-61dafb.svg)](https://reactjs.org/)
  [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
</div>

---

## 📸 Demo

>  ![Aura Login Page](docs/demo.gif)

---------------------------------------------------
| 📉 Dashboard Screenshot & Real-time Analytics   |
---------------------------------------------------

Aura tracks brand mentions across Reddit, YouTube, News sources, and RSS feeds, analyzing sentiment in real-time.

---

## 📖 Overview

**What is it?**
Aura is an intelligent Brand Sentiment Analysis platform designed to give businesses real-time insights into how their brand is perceived across the web.

**Why was it built?**
In today's digital landscape, brand reputation can change in minutes. Aura automates the tedious process of tracking mentions and categorizing sentiment, allowing teams to react swiftly to public perception.

**What problem does it solve?**
Instead of manually scraping social media and news sites, Aura automatically aggregates data, runs advanced Natural Language Processing (NLP) to determine sentiment (positive, negative, neutral), and presents actionable insights through a sleek React dashboard.

---

## ✨ Features

- **✅ Multi-source Scraping**: Aggregates data from Reddit, YouTube, NewsAPI, and custom RSS feeds.
- **✅ AI Sentiment Analysis**: Uses advanced NLP to accurately gauge public sentiment.
- **✅ Real-time Dashboard**: Interactive UI built with React and Recharts for data visualization.
- **✅ Automated Workflows**: Background NLP workers process data asynchronously.
- **✅ Secure Access**: Google OAuth authentication for seamless login.
- **✅ Robust API**: FastAPI backend with Swagger UI and SQLAlchemy ORM.

---

## 🏗 Architecture

```mermaid
graph TD;
    subgraph Data Sources
        R[Reddit]
        Y[YouTube]
        N[NewsAPI]
        RSS[RSS Feeds]
    end

    subgraph Backend - FastAPI
        Scraping[Data Scrapers]
        DB[(PostgreSQL)]
        Worker[NLP Sentiment Worker]
        API[RESTful API]
    end

    subgraph Frontend - React
        Auth[Google OAuth]
        Dash[Analytics Dashboard]
    end

    R --> Scraping
    Y --> Scraping
    N --> Scraping
    RSS --> Scraping

    Scraping --> DB
    Worker <-->|Analyzes text & Updates Sentiment| DB
    API <-->|Serves Data| DB
    
    Auth --> Dash
    Dash <-->|Fetches Insights| API
```

---

## 💻 Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React, Vite, Recharts, Lucide React, Google OAuth |
| **Backend** | Python, FastAPI, SQLAlchemy |
| **AI / NLP** | Background NLP Workers (Hugging Face / custom models) |
| **Database** | PostgreSQL / SQLite |
| **Scraping** | Custom extractors (Reddit, YouTube, NewsAPI) |
| **Authentication**| JWT & Google Identity Services |

---

## 📂 Folder Structure

```text
Aura
│
├── backend/               # FastAPI application
│   ├── alembic/           # Database migrations
│   ├── nlp/               # Sentiment analysis workers
│   ├── routers/           # API Endpoints (auth, brands)
│   ├── scrapers/          # Data extraction modules
│   ├── main.py            # Entry point
│   ├── models.py          # SQLAlchemy models
│   └── requirements.txt   # Python dependencies
│
├── frontend/              # React application
│   ├── src/               # React components, pages, styles
│   ├── public/            # Static assets
│   ├── package.json       # Node dependencies
│   └── vite.config.js     # Vite configuration
│
└── README.md              # Project documentation
```

---

## 🚀 Installation

### 1. Clone the Repository
```bash
git clone https://github.com/yourusername/Aura.git
cd Aura
```

### 2. Backend Setup
```bash
cd backend
python -m venv .venv

# Activate virtual environment
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate

pip install -r requirements.txt
```

### 3. Frontend Setup
```bash
cd ../frontend
npm install
```

---

## 🔐 Environment Variables

Create `.env` files in both the `backend` and `frontend` directories.

**Backend (`backend/.env`)**
```ini
DATABASE_URL=sqlite:///./test.db # Example
REDDIT_CLIENT_ID=your_id
REDDIT_CLIENT_SECRET=your_secret
YOUTUBE_API_KEY=your_key
NEWS_API_KEY=your_key
CORS_ORIGINS=http://localhost:5173
```

**Frontend (`frontend/.env`)**
```ini
VITE_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
VITE_API_BASE_URL=http://localhost:8000
```
*Never expose real keys. Refer to `.env.example` in each folder.*

---

## 🎯 Usage

### Start the Backend Server
```bash
cd backend
uvicorn main:app --reload
```
The API will be available at `http://localhost:8000`

### Start the Frontend
```bash
cd frontend
npm run dev
```
Visit `http://localhost:5173` in your browser.

---

## 📚 API Documentation

Once the backend is running, you can access the interactive API docs:

- **Swagger UI**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **ReDoc**: [http://localhost:8000/redoc](http://localhost:8000/redoc)

---

## 🗺 Roadmap

- [x] Multi-source data scraping (Reddit, YouTube, NewsAPI)
- [x] Real-time NLP sentiment analysis
- [x] React Dashboard with interactive charts
- [ ] Aspect-based Sentiment Analysis (ABSA) enhancements
- [ ] Export reports to PDF/CSV
- [ ] Automated Slack/Email alerts for sentiment drops
- [ ] Competitor comparison view

---

## 🤝 Contributing

We use **[Conventional Commits](https://www.conventionalcommits.org/)** for our commit messages. Please follow this format:
`<type>[optional scope]: <description>` (e.g., `feat(auth): add google oauth login`).

1. **Fork** the repository
2. **Create a branch** (`git checkout -b feature/AmazingFeature`)
3. **Commit your changes** (`git commit -m 'feat: add some AmazingFeature'`)
4. **Push to the branch** (`git push origin feature/AmazingFeature`)
5. **Open a Pull Request**

---

## 📦 Deployment

**Backend (Render / Railway / AWS):**
- Can be containerized with Docker or deployed directly as a Python service.
- Ensure environment variables and database connections are properly configured.

**Frontend (Vercel / Netlify):**
- Run `npm run build` to generate static files.
- Deploy the `dist` folder.

---

## ❓ FAQ

**Does Aura store my data?**
Aura stores fetched mentions and sentiment scores in your configured database.

**Which platforms does it track?**
Currently supported: Reddit, YouTube, NewsAPI, and general RSS feeds.

**Do I need my own API keys?**
Yes, you need to provide your own API keys for Reddit, YouTube, NewsAPI, and Google OAuth.

---

## 📜 License

Distributed under the MIT License. See `LICENSE` for more information.

---

## 🙏 Acknowledgements

- [FastAPI](https://fastapi.tiangolo.com/)
- [React](https://reactjs.org/)
- [Hugging Face](https://huggingface.co/) (NLP models)
- [Recharts](https://recharts.org/)

