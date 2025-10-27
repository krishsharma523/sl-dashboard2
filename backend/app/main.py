import os, io
from datetime import datetime
from typing import Optional
import pandas as pd
import numpy as np
from fastapi import FastAPI, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, JSONResponse
from dotenv import load_dotenv
from joblib import load as joblib_load

from .models import SeriesResponse, PricePoint, ForecastResponse, MetricsResponse, MetricRow, NewsResponse, NewsItem

load_dotenv()

CORS_ALLOW_ORIGINS = os.getenv("CORS_ALLOW_ORIGINS", "*")
MODEL_PATH = os.getenv("MODEL_PATH", "model/model.pkl")
LOG_LEVEL = os.getenv("LOG_LEVEL", "info")

app = FastAPI(title="MoTI Prices Backend", version="0.2.0")

origins = [o.strip() for o in CORS_ALLOW_ORIGINS.split(",")] if CORS_ALLOW_ORIGINS else ["*"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins if origins != ["*"] else ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MODEL = None
if os.path.exists(MODEL_PATH):
    try:
        MODEL = joblib_load(MODEL_PATH)
    except Exception:
        MODEL = None

DATA_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "data", "food_prices_normalized.csv"))

def _load_prices() -> pd.DataFrame:
    if not os.path.exists(DATA_PATH):
        raise FileNotFoundError("food_prices_normalized.csv not found")
    df = pd.read_csv(DATA_PATH)
    return df

@app.get("/health")
def health():
    return {"status": "ok", "time": datetime.utcnow().isoformat()}

@app.get("/api/prices", response_model=SeriesResponse)
def get_prices(commodity: str = Query(..., description="rice|fish|oil or full names"),
               region: str = Query("western"),
               months: int = Query(36, ge=1, le=240)):
    alias = {"rice": "Rice (imported)", "fish": "Fish (bonga)", "oil": "Oil (palm)"}
    commodity_full = alias.get(commodity.lower(), commodity)

    df = _load_prices()
    dff = df[(df["commodity"].str.lower() == commodity_full.lower()) & (df["region"].str.contains(region.split()[0], case=False))].copy()
    if dff.empty:
        # fallback: synthetic
        dates = pd.period_range(end=pd.Period(datetime.utcnow().date(), freq='M'), periods=min(months, 24), freq='M').astype(str).tolist()
        base = 120 if "rice" in commodity.lower() else 95 if "fish" in commodity.lower() else 70
        out = []
        lvl = base
        import random
        for t in dates:
            lvl += (random.random() - 0.5) * 3.0
            out.append(PricePoint(date=t, price=round(max(0, lvl), 2)))
        return SeriesResponse(series=out)

    dff = dff.sort_values("date").tail(months)
    series = [PricePoint(date=str(r.date), price=float(r.price)) for r in dff.itertuples(index=False)]
    return SeriesResponse(series=series)

@app.get("/api/forecast", response_model=ForecastResponse)
def forecast(commodity: str = Query(...), region: str = Query("western")):
    prices = get_prices(commodity=commodity, region=region, months=24).series
    if not prices:
        raise HTTPException(status_code=400, detail="No price history available")
    last = prices[-1].price
    if MODEL is not None and hasattr(MODEL, "predict"):
        try:
            preds = MODEL.predict(np.array([[last]])).ravel()
            f1, f3, f6 = preds.tolist()[:3]
        except Exception:
            f1, f3, f6 = last*1.02, last*1.05, last*1.10
    else:
        f1, f3, f6 = last*1.02, last*1.05, last*1.10
    return ForecastResponse(now=round(last,2), f1=round(f1,2), f3=round(f3,2), f6=round(f6,2), updated_at=datetime.utcnow().isoformat())

@app.get("/api/metrics", response_model=MetricsResponse)
def metrics(commodity: str = Query(...), region: str = Query("western")):
    rows = [
        MetricRow(model="XGBoost", RMSE=6.1, MAPE=8.9, R2=0.82),
        MetricRow(model="Random Forest", RMSE=6.8, MAPE=9.7, R2=0.78),
        MetricRow(model="Holt–Winters", RMSE=7.4, MAPE=10.3, R2=0.72),
    ]
    return MetricsResponse(rows=rows)

@app.get("/api/news", response_model=NewsResponse)
def news():
    items = [
        NewsItem(title="FX rate pressures soften import margins", date="2025-10-10", source="MoF / BoSL"),
        NewsItem(title="Fuel prices hold steady for third month", date="2025-10-05", source="EPD"),
        NewsItem(title="Seasonal harvest improves local supply in South", date="2025-09-28", source="MAF"),
    ]
    return NewsResponse(items=items)

@app.get("/api/reports")
def reports(format: str = Query("csv")):
    if format.lower() != "csv":
        return JSONResponse({"detail": "Only CSV demo implemented"}, status_code=400)
    df = _load_prices()
    buf = io.StringIO()
    df.to_csv(buf, index=False)
    buf.seek(0)
    headers = {"Content-Disposition": f"attachment; filename=price_report_{datetime.utcnow().date().isoformat()}.csv"}
    return StreamingResponse(iter([buf.read()]), media_type="text/csv", headers=headers)
