# Forex Intelligence Suite

React + FastAPI full-stack app. No Docker. Two terminals.

## Structure

```
forex-app/
├── backend/
│   ├── main.py              ← FastAPI entry point
│   ├── requirements.txt
│   └── app/
│       ├── data.py          ← all data generation logic
│       └── routers/
│           ├── rates.py     → GET /api/rates/pairs, /api/rates/history
│           ├── timing.py    → GET /api/timing/weekly, /api/timing/forecast
│           ├── calculator.py→ GET /api/calculator/convert, /api/calculator/table
│           ├── strength.py  → GET /api/strength/
│           └── news.py      → GET /api/news/, /api/news/events
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js       ← proxies /api/* to localhost:8000
    └── src/
        ├── main.jsx
        └── App.jsx          ← complete original UI + API calls
```

---

## How to Run

### Terminal 1 — Start the Backend (FastAPI)

```bash
cd forex-app/backend

# Create virtual environment
python -m venv venv

# Activate it
source venv/bin/activate        # Mac / Linux
# venv\Scripts\activate         # Windows

# Install packages
pip install -r requirements.txt

# Start server
uvicorn main:app --reload --port 8000
```

You should see:
```
INFO:     Uvicorn running on http://127.0.0.1:8000
```

---

### Terminal 2 — Start the Frontend (React)

```bash
cd forex-app/frontend

npm install

npm run dev
```

You should see:
```
  VITE ready in xxx ms
  ➜  Local:   http://localhost:5173/
```

---

### Open in your browser

```
http://localhost:5173
```

Click **Get Started** → select a currency pair → all 6 tabs work.

---

## API Docs (when backend is running)

```
http://localhost:8000/docs
```

---

## Notes

- The frontend fetches data from FastAPI via `/api/*` routes
- Vite's dev proxy forwards those requests to `http://127.0.0.1:8000` automatically
- If the backend is not running, the UI still renders using local generated data as fallback
- No Docker, no databases, no environment variables needed
