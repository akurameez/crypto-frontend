// --- App.js ---
import React, { useEffect, useMemo, useRef, useState } from "react";
import "./App.css";

/**
 * Premium tabbed full-screen layout with 3 tables and 3 graphs.
 * - Header + Footer (brand: "Wealth.io")
 * - Chrome-style tab switcher
 * - iPhone-style theme switch (Light / Dark), persisted to localStorage
 * - Subtle animations and effects
 * - Entry spinner animation (crypto-exchange style)
 * - Keyboard shortcuts:
 *   - Ctrl+Tab → next tab
 *   - Ctrl+Shift+Tab → previous tab
 *   - Ctrl+1..6 → jump to a specific tab
 *
 * Replace the mock data with your live crypto data when ready.
 */

// ---------- Mock crypto data (replace with live data) ----------
const gainers = [
  { symbol: "SOL", name: "Solana", price: 187.42, change: 6.3, volume: 2_340_112_220 },
  { symbol: "TON", name: "Toncoin", price: 6.21, change: 5.4, volume: 684_221_031 },
  { symbol: "LINK", name: "Chainlink", price: 15.88, change: 4.1, volume: 442_992_110 },
  { symbol: "ARB", name: "Arbitrum", price: 1.12, change: 3.6, volume: 310_224_550 },
  { symbol: "APT", name: "Aptos", price: 8.74, change: 3.2, volume: 198_004_331 },
];

const losers = [
  { symbol: "XRP", name: "XRP", price: 0.54, change: -2.9, volume: 1_204_110_311 },
  { symbol: "ADA", name: "Cardano", price: 0.41, change: -2.3, volume: 512_220_114 },
  { symbol: "DOGE", name: "Dogecoin", price: 0.13, change: -1.8, volume: 1_102_220_999 },
  { symbol: "SHIB", name: "Shiba Inu", price: 0.000021, change: -1.2, volume: 384_552_001 },
  { symbol: "FIL", name: "Filecoin", price: 4.62, change: -0.8, volume: 210_115_008 },
];

const active = [
  { symbol: "BTC", name: "Bitcoin", price: 67654, change: 1.1, volume: 18_334_220_000 },
  { symbol: "ETH", name: "Ethereum", price: 3441, change: 0.9, volume: 9_114_003_441 },
  { symbol: "USDT", name: "Tether", price: 1.00, change: 0.0, volume: 39_224_118_551 },
  { symbol: "BNB", name: "BNB", price: 585.2, change: 0.6, volume: 1_884_441_220 },
  { symbol: "SOL", name: "Solana", price: 187.42, change: 6.3, volume: 2_340_112_220 },
];

// 3 example series for charts (replace with your own timeseries)
const chartSeries = {
  BTC: [65500, 66020, 65840, 66210, 66800, 67050, 67110, 66900, 67220, 67510, 67400, 67654],
  ETH: [3300, 3345, 3330, 3360, 3385, 3410, 3400, 3425, 3430, 3441],
  SOL: [174, 176, 179, 178, 181, 183, 185, 184, 186, 187.42],
};

// ---------- Small components ----------
function NumberCell({ value, suffix = "" }) {
  const isNeg = value < 0;
  return (
    <span className={isNeg ? "neg" : "pos"}>
      {isNeg ? value.toFixed(2) : `+${value.toFixed(2)}`}
      {suffix}
    </span>
  );
}

function DataTable({ title, rows }) {
  return (
    <div className="panel">
      <div className="panel-header">
        <h2>{title}</h2>
      </div>
      <div className="panel-body table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Symbol</th>
              <th>Name</th>
              <th className="num">Price</th>
              <th className="num">Change</th>
              <th className="num">Volume</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.symbol}>
                <td className="mono">{r.symbol}</td>
                <td className="truncate">{r.name}</td>
                <td className="num">{typeof r.price === 'number' ? r.price.toLocaleString() : r.price}</td>
                <td className="num">
                  <NumberCell value={r.change} suffix="%" />
                </td>
                <td className="num">{r.volume.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SvgLineChart({ title, series, height = 420 }) {
  // Ensure point never overflows the frame by clamping to safe bounds
  const padding = 32;
  const w = 1200; // SVG internal width (scaled via CSS)
  const h = height;
  const dotR = 5; // radius of the moving point
  const min = Math.min(...series);
  const max = Math.max(...series);
  const range = Math.max(1e-9, max - min);
  const stepX = series.length > 1 ? (w - padding * 2) / (series.length - 1) : 0;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  const yFromVal = (v) => padding + (h - padding * 2) * (1 - (v - min) / range);

  const path = series
    .map((v, i) => {
      const x = clamp(padding + i * stepX, padding + dotR, w - padding - dotR);
      const y = clamp(yFromVal(v), padding + dotR, h - padding - dotR);
      return `${i === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(" ");

  const yTicks = 4;
  const tickVals = Array.from({ length: yTicks + 1 }, (_, i) => min + (range * i) / yTicks);

  // Compute last point (clamped)
  const iLast = series.length - 1;
  const lastX = clamp(padding + iLast * stepX, padding + dotR, w - padding - dotR);
  const lastY = clamp(yFromVal(series[iLast] ?? min), padding + dotR, h - padding - dotR);

  return (
    <div className="panel">
      <div className="panel-header">
        <h2>{title}</h2>
      </div>
      <div className="panel-body chart-wrap">
        <svg
          className="chart"
          viewBox={`0 0 ${w} ${h}`}
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label={`${title} line chart`}
        >
          {/* Grid */}
          {tickVals.map((tv, i) => {
            const y = clamp(yFromVal(tv), padding + 0.5, h - padding - 0.5);
            return <line key={i} x1={padding} y1={y} x2={w - padding} y2={y} className="grid" />;
          })}
          {/* Axis */}
          <rect x={padding} y={padding} width={w - padding * 2} height={h - padding * 2} className="frame" />
          {/* Path with draw animation */}
          <defs>
            <linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" />
              <stop offset="100%" />
            </linearGradient>
          </defs>
          <path d={path} className="line draw" pathLength="1" strokeLinecap="round" strokeLinejoin="round" />
          {/* End marker dot (clamped) */}
          {series.length > 0 && <circle cx={lastX} cy={lastY} r={dotR} className="dot pulse" />}
          {/* Y labels */}
          {tickVals.map((tv, i) => {
            const y = clamp(yFromVal(tv), padding + 10, h - padding - 2);
            return (
              <text key={i} x={8} y={y} className="axis-text">
                {tv.toLocaleString()}
              </text>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

// ---------- Tabs root ----------
const initialTabs = [
  { id: "t1", label: "Gainers", type: "table", element: <DataTable title="Top Gainers" rows={gainers} /> },
  { id: "t2", label: "Losers", type: "table", element: <DataTable title="Top Losers" rows={losers} /> },
  { id: "t3", label: "Active", type: "table", element: <DataTable title="Most Active" rows={active} /> },
  { id: "c1", label: "BTC", type: "chart", element: <SvgLineChart title="BTC — Price" series={chartSeries.BTC} /> },
  { id: "c2", label: "ETH", type: "chart", element: <SvgLineChart title="ETH — Price" series={chartSeries.ETH} /> },
  { id: "c3", label: "SOL", type: "chart", element: <SvgLineChart title="SOL — Price" series={chartSeries.SOL} /> },
];

export default function App() {
  const [tabs] = useState(initialTabs);
  const [activeIndex, setActiveIndex] = useState(0);
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") || "dark");
  const [showIntro, setShowIntro] = useState(true);
  const containerRef = useRef(null);

  const go = (dir) => setActiveIndex((i) => (i + dir + tabs.length) % tabs.length);

  useEffect(() => {
    function onKeyDown(e) {
      // Ctrl + Tab / Ctrl + Shift + Tab
      if (e.key === "Tab" && e.ctrlKey) {
        e.preventDefault();
        if (e.shiftKey) go(-1);
        else go(1);
        return;
      }
      // Ctrl + 1..6 -> jump to tab
      if (e.ctrlKey) {
        const n = Number(e.key);
        if (n >= 1 && n <= tabs.length) {
          e.preventDefault();
          setActiveIndex(n - 1);
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [tabs.length]);

  useEffect(() => {
    localStorage.setItem("theme", theme);
  }, [theme]);

  // Intro spinner (skip for reduced motion)
  useEffect(() => {
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { setShowIntro(false); return; }
    const t = setTimeout(() => setShowIntro(false), 1600);
    return () => clearTimeout(t);
  }, []);

  const activeTab = useMemo(() => tabs[activeIndex], [tabs, activeIndex]);

  return (
    <div className="app" data-theme={theme} ref={containerRef}>
      {showIntro && (
        <div className="intro-overlay" onClick={() => setShowIntro(false)} aria-hidden>
          <div className="crypto-spinner" role="img" aria-label="Loading Wealth.io">
            <div className="ring ring-a" />
            <div className="ring ring-b" />
            <div className="ring ring-c" />
            <div className="candle-stack">
              <span className="bar up" />
              <span className="bar down" />
              <span className="bar up" />
            </div>
            <div className="spinner-label">Wealth.io</div>
          </div>
        </div>
      )}

      {/* Site Header */}
      <div className="site-header">
        <div className="brand">
          <div className="logo-gem" aria-hidden />
          <div className="brand-text">
            <span className="brand-name">Wealth.io</span>
            <span className="brand-sub">Crypto & Markets Workspace</span>
          </div>
        </div>
        <div className="actions">
          {/* iPhone-style theme switch */}
          <label className="ios-switch" title="Toggle theme">
            <input
              type="checkbox"
              aria-label="Toggle light/dark mode"
              checked={theme === 'light'}
              onChange={(e) => setTheme(e.target.checked ? 'light' : 'dark')}
            />
            <span className="ios-track">
              <span className="ios-knob" />
              <span className="ios-icons">
                <span className="sun" aria-hidden>☀</span>
                <span className="moon" aria-hidden>🌙</span>
              </span>
            </span>
          </label>
        </div>
      </div>

      {/* Tab Bar */}
      <header className="tabbar" role="tablist" aria-label="Crypto Views">
        {tabs.map((t, i) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={i === activeIndex}
            className={`tab ${i === activeIndex ? "active" : ""}`}
            onClick={() => setActiveIndex(i)}
            title={`Ctrl+${i + 1}`}
          >
            <span className="tab-label">{t.label}</span>
          </button>
        ))}
      </header>

      {/* Fullscreen Viewport */}
      <main className="viewport" role="tabpanel" aria-labelledby={activeTab.id}>
        <div className="panel-host fade-slide" key={activeTab.id}>
          {activeTab.element}
        </div>
      </main>

      {/* Footer */}
      <footer className="site-footer">
        <div className="footer-left">© {new Date().getFullYear()} Wealth.io</div>
        <div className="footer-center">Shortcuts: Ctrl+Tab / Ctrl+Shift+Tab • Ctrl+1..6</div>
        <div className="footer-right">v1.2</div>
      </footer>
    </div>
  );
}

