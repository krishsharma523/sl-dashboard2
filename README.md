# MoTI Prices — Full Project (Single Folder)

This folder contains **frontend** (Vite + React + Tailwind + Recharts) and **backend** (FastAPI) ready for local run and free deployment.

## Local quick start
### 1) Backend
```
cd backend
python -m venv .venv && . .venv/Scripts/activate   # mac/linux: . .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

### 2) Frontend
```
cd frontend
npm i
npm run dev
```
The frontend dev server proxies `/api` to `http://127.0.0.1:8000` for you.

## Free deploy
- **Backend (Render)**: push `backend/` to a GitHub repo and create a new Web Service. Use the Start command from `render.yaml`.
- **Frontend (Netlify)**: in `frontend/`, run `npm run build` and upload `dist/` to Netlify Drop or connect the repo.

## Configure API base for production
In `frontend/.env`:
```
VITE_API_BASE=https://<your-backend>.onrender.com
```
Rebuild the frontend.

## Data
The backend expects `data/food_prices_normalized.csv` (included here), with columns: `date (YYYY-MM)`, `commodity`, `region`, `price`.
