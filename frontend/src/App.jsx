import React, { useEffect, useMemo, useState } from "react";
import { BrowserRouter, Routes, Route, NavLink } from "react-router-dom";
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine
} from "recharts";
import { API_BASE, fetchJSON } from './lib/api';

/********************** UI PRIMITIVES **********************/
function Container({ children }) {
  return <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">{children}</div>;
}
function Card({ title, subtitle, right, children }) {
  return (
    <div className="bg-white rounded-2xl shadow-md ring-1 ring-black/5 p-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
        <div>
          {title && <h3 className="text-lg font-semibold text-slate-900">{title}</h3>}
          {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
        </div>
        {right}
      </div>
      {children}
    </div>
  );
}
function Select({ label, value, onChange, options }) {
  return (
    <label className="flex flex-col text-sm gap-1">
      <span className="font-medium text-slate-700">{label}</span>
      <select
        className="h-10 rounded-xl border border-slate-200 bg-white px-3 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </label>
  );
}
function Range({ label, value, onChange, min = 6, max = 60, step = 1, suffix = " mo" }) {
  return (
    <label className="flex flex-col text-sm gap-1">
      <span className="font-medium text-slate-700">{label}</span>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))} className="accent-emerald-600" />
      <span className="text-slate-500">{value}{suffix}</span>
    </label>
  );
}
function Stat({ label, value, trend }) {
  const trendColor = trend > 0 ? "text-rose-600" : trend < 0 ? "text-emerald-600" : "text-slate-600";
  const arrow = trend > 0 ? "▲" : trend < 0 ? "▼" : "—";
  return (
    <div className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-100">
      <div className="text-sm text-slate-500">{label}</div>
      <div className="mt-1 flex items-baseline gap-2">
        <div className="text-2xl font-semibold text-slate-900">{value}</div>
        <div className={`text-xs ${trendColor}`}>{arrow} {Math.abs(trend)}%</div>
      </div>
    </div>
  );
}
function Badge({ children, tone = "emerald" }) {
  const tones = {
    emerald: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    amber: "bg-amber-50 text-amber-700 ring-amber-200",
    rose: "bg-rose-50 text-rose-700 ring-rose-200",
    slate: "bg-slate-50 text-slate-700 ring-slate-200",
  };
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${tones[tone]}`}>{children}</span>;
}

/********************** HELPERS **********************/
const COMMODITIES = [
  { value: "rice", label: "Rice (imported)" },
  { value: "fish", label: "Fish (bonga)" },
  { value: "oil", label: "Oil (palm)" },
];
const REGIONS = [
  { value: "western", label: "Western Area" },
  { value: "northern", label: "Northern" },
  { value: "southern", label: "Southern" },
  { value: "eastern", label: "Eastern" },
  { value: "all", label: "All Regions" },
];
function monthsBack(n) {
  const out = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }
  return out;
}
function makeSeries(n = 36, base = 100, volatility = 5) {
  const labels = monthsBack(n);
  let level = base;
  const series = labels.map((t) => {
    level = level + (Math.random() - 0.5) * volatility;
    return { date: t, price: Math.max(0, Number(level.toFixed(2))) };
  });
  return series;
}
function movingAverage(arr, window = 3) {
  return arr.map((_, i) => {
    const slice = arr.slice(Math.max(0, i - window + 1), i + 1);
    const avg = slice.reduce((s, d) => s + d.price, 0) / slice.length;
    return { date: arr[i].date, price: Number(avg.toFixed(2)) };
  });
}
function pctChange(a, b) {
  if (!a || !b || a === 0) return 0;
  return Number((((b - a) / a) * 100).toFixed(1));
}

/********************** GLOBAL STATE **********************/
function useFilters() {
  const [commodity, setCommodity] = useState("rice");
  const [region, setRegion] = useState("western");
  const [months, setMonths] = useState(36);
  const [showMA, setShowMA] = useState(true);
  const [changeView, setChangeView] = useState(false);
  return { commodity, setCommodity, region, setRegion, months, setMonths, showMA, setShowMA, changeView, setChangeView };
}
const FiltersContext = React.createContext(null);

/********************** NAV LAYOUT **********************/
function Layout({ children }) {
  const nav = [
    { to: "/", label: "Home" },
    { to: "/trends", label: "Price Trends" },
    { to: "/forecast", label: "Forecast" },
    { to: "/insights", label: "Market Insights" },
    { to: "/reports", label: "Reports" },
    { to: "/contact", label: "Contact" },
  ];
  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50 to-white">
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-slate-200">
        <Container>
          <div className="flex items-center justify-between py-3">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 grid place-content-center rounded-xl bg-emerald-600 text-white font-bold">SL</div>
              <div>
                <div className="text-sm font-semibold text-slate-900">Ministry of Trade & Industry</div>
                <div className="text-xs text-slate-500">AI/ML Price Monitoring Dashboard</div>
              </div>
            </div>
            <nav className="hidden md:flex items-center gap-6 text-sm">
              {nav.map((n) => (
                <NavLink key={n.to} to={n.to}
                  className={({ isActive }) =>
                    `px-2 py-1 rounded-full ${isActive ? "bg-emerald-100 text-emerald-700" : "text-slate-700 hover:text-emerald-700"}`
                  }>{n.label}</NavLink>
              ))}
            </nav>
          </div>
        </Container>
      </header>
      <main><Container>{children}</Container></main>
      <footer className="mt-8 border-t border-slate-200">
        <Container>
          <div className="py-6 text-xs text-slate-500 flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between">
            <div>© {new Date().getFullYear()} Government of Sierra Leone — Ministry of Trade & Industry</div>
            <div className="flex gap-3">
              <a className="hover:text-emerald-700" href="#">Privacy</a>
              <a className="hover:text-emerald-700" href="#">Terms</a>
              <a className="hover:text-emerald-700" href="#">Security</a>
            </div>
          </div>
        </Container>
      </footer>
    </div>
  );
}

/********************** DATA ADAPTERS **********************/
async function loadSeriesFromAPI(commodity, region, months) {
  const url = `/api/prices?commodity=${encodeURIComponent(commodity)}&region=${encodeURIComponent(region)}&months=${months}`;
  const json = await fetchJSON(url);
  if (json && Array.isArray(json.series)) return json.series;
  throw new Error('Bad API response');
}
async function loadForecastFromAPI(commodity, region) {
  const url = `/api/forecast?commodity=${encodeURIComponent(commodity)}&region=${encodeURIComponent(region)}`;
  return fetchJSON(url);
}

/********************** HOME **********************/
function Home() {
  const { commodity, setCommodity, region, setRegion } = React.useContext(FiltersContext);
  const [series, setSeries] = useState(null);
  const [ma, setMa] = useState(null);
  const [forecast, setForecast] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const s = API_BASE ? await loadSeriesFromAPI(commodity, region, 24) : makeSeries(24, commodity === "rice" ? 120 : commodity === "fish" ? 95 : 70, 6);
        if (!cancelled) {
          setSeries(s);
          setMa(movingAverage(s, 3));
        }
        const f = API_BASE ? await loadForecastFromAPI(commodity, region) : null;
        if (!cancelled) setForecast(f);
      } catch {
        const s = makeSeries(24, commodity === "rice" ? 120 : commodity === "fish" ? 95 : 70, 6);
        setSeries(s); setMa(movingAverage(s, 3)); setForecast(null);
      }
    })();
    return () => { cancelled = true; };
  }, [commodity, region]);

  if (!series) return <div>Loading…</div>;

  const last = series.at(-1)?.price ?? 0;
  const f1 = forecast ? Number(forecast.f1) : Number((last * 1.02).toFixed(2));
  const f3 = forecast ? Number(forecast.f3) : Number((last * 1.06).toFixed(2));
  const f6 = forecast ? Number(forecast.f6) : Number((last * 1.12).toFixed(2));

  const change1 = pctChange(last, f1);
  const change3 = pctChange(last, f3);
  const change6 = pctChange(last, f6);
  const alertTone = change3 >= 10 || change6 >= 15 ? "rose" : change3 <= -5 ? "emerald" : "amber";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2">
        <Card
          title="Current & Forecasted Prices"
          subtitle={API_BASE ? "Live from API with 1M / 3M / 6M outlook" : "Demo data (set VITE_API_BASE to enable live API)"}
          right={
            <div className="flex gap-3">
              <Select label="Commodity" value={commodity} onChange={setCommodity} options={COMMODITIES} />
              <Select label="Region" value={region} onChange={setRegion} options={REGIONS} />
            </div>
          }
        >
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series} margin={{ top: 10, right: 20, bottom: 0, left: -10 }}>
                <defs>
                  <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Area type="monotone" dataKey="price" stroke="#059669" fill="url(#g1)" />
                {ma && <Line type="monotone" data={ma} dataKey="price" stroke="#0ea5e9" dot={false} strokeDasharray="4 4" />}
                <ReferenceLine y={last} label={{ value: "Current", position: "insideTopRight" }} stroke="#475569" strokeDasharray="3 3" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Stat label="Now" value={`${last} SLE`} trend={0} />
            <Stat label="+1M Forecast" value={`${f1} SLE`} trend={change1} />
            <Stat label="+3M Forecast" value={`${f3} SLE`} trend={change3} />
          </div>
        </Card>
      </div>
      <div className="lg:col-span-1">
        <Card title="Alerts" subtitle="Significant projected changes">
          <div className="flex items-center gap-3">
            <Badge tone={alertTone}>{change6 >= 0 ? "+" : ""}{change6}% in 6 months</Badge>
            <span className="text-sm text-slate-600">Thresholds: +15% / −5%</span>
          </div>
          <ul className="mt-3 list-disc pl-5 text-sm text-slate-700 space-y-2">
            <li>Projected {change6 >= 0 ? "increase" : "decrease"} of <b>{Math.abs(change6)}%</b> by 6 months.</li>
            <li>Consider procurement planning and buffer stock adjustments.</li>
            <li>Monitor FX and fuel costs; shocks may amplify volatility.</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}

/********************** PRICE TRENDS **********************/
function Trends() {
  const { commodity, setCommodity, region, setRegion, months, setMonths, showMA, setShowMA, changeView, setChangeView } = React.useContext(FiltersContext);
  const [data, setData] = useState(null);
  const [ma, setMa] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const s = API_BASE ? await loadSeriesFromAPI(commodity, region, months) :
          makeSeries(months, commodity === "rice" ? 120 : commodity === "fish" ? 95 : 70, 6);
        if (!cancelled) { setData(s); setMa(movingAverage(s, 3)); }
      } catch {
        const s = makeSeries(months, commodity === "rice" ? 120 : commodity === "fish" ? 95 : 70, 6);
        setData(s); setMa(movingAverage(s, 3));
      }
    })();
    return () => { cancelled = true; };
  }, [commodity, region, months]);

  if (!data) return <div>Loading…</div>;

  const transformed = changeView
    ? data.map((d, i) => {
        const prev = i === 0 ? d.price : data[i - 1].price;
        const change = prev ? Number((((d.price - prev) / prev) * 100).toFixed(1)) : 0;
        return { ...d, change };
      })
    : data;

  return (
    <div className="grid grid-cols-1 gap-6">
      <Card
        title="Interactive Price Trends"
        subtitle={API_BASE ? "Live from API" : "Demo data"}
        right={
          <div className="flex flex-wrap gap-3">
            <Select label="Commodity" value={commodity} onChange={setCommodity} options={COMMODITIES} />
            <Select label="Region" value={region} onChange={setRegion} options={REGIONS} />
            <Range label="History" value={months} onChange={setMonths} min={12} max={72} />
          </div>
        }
      >
        <div className="flex items-center gap-6 mb-4">
          <label className="inline-flex items-center gap-2"><input type="checkbox" className="h-4 w-4" checked={showMA} onChange={(e)=>setShowMA(e.target.checked)} /><span className="text-sm">3-mo moving average</span></label>
          <label className="inline-flex items-center gap-2"><input type="checkbox" className="h-4 w-4" checked={changeView} onChange={(e)=>setChangeView(e.target.checked)} /><span className="text-sm">Show % change</span></label>
        </div>
        <div className="h-96">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={transformed} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} domain={["auto","auto"]} />
              <Tooltip />
              {!changeView && <Line type="monotone" dataKey="price" stroke="#0ea5e9" dot={false} />}
              {showMA && !changeView && <Line type="monotone" data={ma} dataKey="price" stroke="#059669" dot={false} strokeDasharray="4 4" />}
              {changeView && <Line type="monotone" dataKey="change" stroke="#ef4444" dot={false} />}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}

/********************** FORECAST **********************/
function Forecast() {
  const { commodity, region } = React.useContext(FiltersContext);
  const [metrics, setMetrics] = useState([
    { model: "XGBoost", RMSE: 6.1, MAPE: 8.9, R2: 0.82 },
    { model: "Random Forest", RMSE: 6.8, MAPE: 9.7, R2: 0.78 },
    { model: "Holt–Winters", RMSE: 7.4, MAPE: 10.3, R2: 0.72 },
  ]);
  const [forecast, setForecast] = useState(null);
  const [nowVal, setNowVal] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const series = API_BASE ? await loadSeriesFromAPI(commodity, region, 24) : null;
        const n = series ? series.at(-1)?.price : null;
        if (!cancelled) setNowVal(n);
        const f = API_BASE ? await loadForecastFromAPI(commodity, region) : null;
        if (!cancelled) setForecast(f);
      } catch {
        setForecast(null);
      }
    })();
    return () => { cancelled = true; };
  }, [commodity, region]);

  const now = forecast ? Number(forecast.now) : (nowVal ?? 100);
  const f1 = forecast ? Number(forecast.f1) : Number((now * 1.02).toFixed(2));
  const f3 = forecast ? Number(forecast.f3) : Number((now * 1.05).toFixed(2));
  const f6 = forecast ? Number(forecast.f6) : Number((now * 1.10).toFixed(2));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2">
        <Card title="Model Outputs" subtitle={API_BASE ? "Live API forecasts" : "Demo heuristic"}>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <Stat label="Now" value={`${now} SLE`} trend={0} />
            <Stat label="+1M" value={`${f1} SLE`} trend={pctChange(now, f1)} />
            <Stat label="+3M" value={`${f3} SLE`} trend={pctChange(now, f3)} />
            <Stat label="+6M" value={`${f6} SLE`} trend={pctChange(now, f6)} />
          </div>
        </Card>
        <div className="mt-6">
          <Card title="Backtest Curve" subtitle="Last 24 months: actual vs. model fit (demo)">
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={makeSeries(24, 100, 5)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="price" name="Actual" stroke="#111827" dot={false} />
                  <Line type="monotone" data={movingAverage(makeSeries(24, 100, 5), 1)} dataKey="price" name="Model" stroke="#10b981" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      </div>
      <div className="lg:col-span-1">
        <Card title="Performance Metrics" subtitle="Compare models (demo)">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="model" />
                <YAxis yAxisId="left" orientation="left" />
                <YAxis yAxisId="right" orientation="right" />
                <Tooltip />
                <Legend />
                <Bar dataKey="RMSE" yAxisId="left" fill="#0ea5e9" />
                <Bar dataKey="MAPE" yAxisId="left" fill="#a78bfa" />
                <Bar dataKey="R2" yAxisId="right" fill="#10b981" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <ul className="text-sm text-slate-600 mt-3 list-disc pl-5">
            <li>Trained on monthly prices (≤ 2024), leakage-safe lag features.</li>
            <li>Holt–Winters fallback where history &lt; 18 points.</li>
            <li>Metrics from rolling-origin cross-validation.</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}

/********************** MARKET INSIGHTS **********************/
function Insights() {
  const news = [
    { title: "FX rate pressures soften import margins", date: "2025-10-10", source: "MoF / BoSL" },
    { title: "Fuel prices hold steady for third month", date: "2025-10-05", source: "EPD" },
    { title: "Seasonal harvest improves local supply in South", date: "2025-09-28", source: "MAF" },
  ];
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2">
        <Card title="Supply–Demand Balance" subtitle="Composite indicator (demo)">
          <div className="h-72 grid place-content-center">
            <div className="text-center">
              <div className="text-6xl font-bold text-emerald-600">0.58</div>
              <div className="text-sm text-slate-500">(0 tight – 1 loose). Current balance suggests moderate supply slack.</div>
            </div>
          </div>
        </Card>
        <div className="mt-6">
          <Card title="Geospatial View" subtitle="Regional price differentials (demo)">
            <div className="aspect-[16/9] w-full rounded-xl bg-[url('https://upload.wikimedia.org/wikipedia/commons/thumb/2/2d/Sierra_Leone_%28orthographic_projection%29.svg/640px-Sierra_Leone_%28orthographic_projection%29.svg.png')] bg-cover bg-center" />
            <p className="mt-3 text-sm text-slate-600">Integrate with Leaflet/Mapbox for interactive layers (markets, routes, rainfall, supply nodes).</p>
          </Card>
        </div>
      </div>
      <div className="lg:col-span-1">
        <Card title="Market News & Signals" subtitle="Configured feeds (demo)">
          <ul className="divide-y divide-slate-200">
            {news.map((n, i) => (
              <li key={i} className="py-3">
                <div className="text-sm font-medium text-slate-900">{n.title}</div>
                <div className="text-xs text-slate-500">{n.source} · {n.date}</div>
              </li>
            ))}
          </ul>
          <p className="text-xs text-slate-500 mt-3">Hook this to RSS / APIs (e.g., customs, FX, fuel, rainfall) with moderation and provenance.</p>
        </Card>
      </div>
    </div>
  );
}

/********************** REPORTS **********************/
function Reports() {
  const sample = [
    { date: "2025-08", commodity: "Rice (imported)", region: "Western Area", price: 124.3 },
    { date: "2025-09", commodity: "Rice (imported)", region: "Western Area", price: 126.0 },
    { date: "2025-10", commodity: "Rice (imported)", region: "Western Area", price: 128.5 },
  ];
  function downloadCSV() {
    const header = Object.keys(sample[0]).join(",");
    const rows = sample.map((r) => Object.values(r).join(","));
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "price_report_demo.csv";
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <div className="grid grid-cols-1 gap-6">
      <Card title="Auto-Generated Reports" subtitle="Download snapshots and analytics">
        <div className="flex flex-wrap gap-3">
          <button onClick={downloadCSV} className="h-10 px-4 rounded-xl bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700">Download CSV</button>
          <button className="h-10 px-4 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800">Export PDF</button>
          <button className="h-10 px-4 rounded-xl bg-white ring-1 ring-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50">Schedule (Email)</button>
        </div>
        <p className="mt-4 text-sm text-slate-600">Connect to backend endpoints like <code className="bg-slate-100 px-1 rounded">/api/reports?format=pdf</code> to serve official watermarked reports with auditor logs.</p>
      </Card>
      <Card title="Report Templates" subtitle="MoTI branding, cover, methodology, appendices">
        <ul className="text-sm text-slate-700 list-disc pl-5 space-y-1">
          <li>Executive summary with key indicators & alerts.</li>
          <li>Methods (data sources, model selection rules, validation).</li>
          <li>Regional breakouts, market tables, anomaly notes.</li>
          <li>Governance & responsible use (forecasts are decision aids).</li>
        </ul>
      </Card>
    </div>
  );
}

/********************** CONTACT **********************/
function Contact() {
  const [status, setStatus] = useState(null);
  function onSubmit(e) {
    e.preventDefault();
    setStatus("Thanks! We received your message and will respond shortly.");
  }
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2">
        <Card title="Feedback & Support" subtitle="Tell us how we can improve">
          <form onSubmit={onSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="text-sm">
              <div className="font-medium text-slate-700">Name</div>
              <input className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3" required />
            </label>
            <label className="text-sm">
              <div className="font-medium text-slate-700">Email</div>
              <input type="email" className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3" required />
            </label>
            <label className="text-sm sm:col-span-2">
              <div className="font-medium text-slate-700">Message</div>
              <textarea rows={4} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2" required />
            </label>
            <div className="sm:col-span-2 flex items-center gap-3">
              <button className="h-10 px-4 rounded-xl bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700" type="submit">Send</button>
              {status && <span className="text-sm text-emerald-700">{status}</span>}
            </div>
          </form>
        </Card>
      </div>
      <div className="lg:col-span-1">
        <Card title="Contact Details" subtitle="Ministry of Trade & Industry — Sierra Leone">
          <div className="text-sm text-slate-700 space-y-2">
            <div><b>Email:</b> moti-prices@example.gov.sl</div>
            <div><b>Phone:</b> +232 00 000 000</div>
            <div><b>Address:</b> Youyi Building, Brookfields, Freetown</div>
            <div><b>Hours:</b> Mon–Fri, 9:00–17:00 GMT</div>
          </div>
        </Card>
      </div>
    </div>
  );
}

/********************** APP (Router + Filters) **********************/
function AppShell() {
  const filters = useFilters();
  return (
    <FiltersContext.Provider value={filters}>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/trends" element={<Trends />} />
          <Route path="/forecast" element={<Forecast />} />
          <Route path="/insights" element={<Insights />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/contact" element={<Contact />} />
        </Routes>
      </Layout>
    </FiltersContext.Provider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}
