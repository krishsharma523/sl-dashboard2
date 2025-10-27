from pydantic import BaseModel
from typing import List, Optional

class PricePoint(BaseModel):
    date: str
    price: float

class SeriesResponse(BaseModel):
    series: List[PricePoint]

class ForecastResponse(BaseModel):
    now: float
    f1: float
    f3: float
    f6: float
    updated_at: str

class MetricRow(BaseModel):
    model: str
    RMSE: float
    MAPE: float
    R2: float

class MetricsResponse(BaseModel):
    rows: List[MetricRow]

class NewsItem(BaseModel):
    title: str
    date: str
    source: str
    url: Optional[str] = None

class NewsResponse(BaseModel):
    items: List[NewsItem]
