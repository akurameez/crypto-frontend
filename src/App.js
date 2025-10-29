// --- App.js ---
import React, { useEffect, useMemo, useRef, useState } from "react";
import "./App.css";

/**
 * Premium tabbed full-screen layout with 3 tables and 3 graphs.
 * - Header + Footer (brand: "Wealth.io")
 * - Chrome-style tab switcher
 * - Theme switch (Light / Dark), persisted to localStorage
 * - Subtle animations and effects
 * - Entry spinner animation (crypto-exchange style)
 * - Keyboard shortcuts:
 *   - Ctrl+Tab → next tab
 *   - Ctrl+Shift+Tab → previous tab
 *   - Ctrl+1..6 → jump to a specific tab
 *
 * Replace the mock data with your live stocks/crypto data.
 */

// ---------- Mock data (replace with real data) ----------
const gainers = [
  { symbol: "HBL", name: "Habib Bank Ltd.", price: 132.45, change: 3.2, volume: 1250340 },
  { symbol: "OGDC", name: "Oil & Gas Dev.", price: 104.1, change: 2.5, volume: 853220 },
  { symbol: "PPL", name: "Pak Petroleum", price: 88.75, change: 1.9, volume: 669410 },
  { symbol: "SYS", name: "Systems Ltd.", price: 484.0, change: 1.3, volume: 140320 },
  { symbol: "LUCK", name: "Lucky Cement", price: 649.9, change: 0.9, volume: 110240 },
];

const losers = [
  { symbol: "TRG", name: "TRG Pakistan", price: 82.2, change: -2.8, volume: 420010 },
  { symbol: "UNITY", name: "Unity Foods", price: 23.6, change: -1.9, volume: 900221 },
  { symbol: "GGL", name: "Ghani Global", price: 9.1, change: -1.1, volume: 310222 },
  { symbol: "PAEL", name: "Pak Elektron", price: 18.8, change: -0.9, volume: 210122 },
  { symbol: "MLCF", name: "Maple Leaf", price: 39.7, change: -0.6, volume: 180444 },
];

const active = [
  { symbol: "KEL", name: "K-Electric", price: 4.93, change: 0.2, volume: 15400444 },
  { symbol: "WTL", name: "WorldCall", price: 1.31, change: 0.1, volume: 12400233 },
  { symbol: "BOTS", name: "Bots", price: 10.7, change: 0.4, volume: 930120 },
  { symbol: "TELE", name: "Telecard", price: 8.5, change: -0.2, volume: 830221 },
  { symbol: "PRL", name: "Pak Refinery", price: 22.4, change: 0.3, volume: 790541 },
];

// 3 example series for charts (replace with your own timeseries)
const chartSeries = {
  HBL: [127, 129, 131, 130, 132, 133, 132, 134, 133, 135, 136, 132, 134, 138, 137],
  OGDC: [98, 99, 100, 102, 101, 103, 105, 104, 103, 104.5, 106, 105, 104, 105.5, 107],
  PPL: [82, 83, 84, 84.5, 85, 86, 86.5, 87, 86, 87.5, 88, 88.2, 88.5, 88.7, 88.75],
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
                <td className="num">{r.price.toFixed(2)}</td>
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
  const padding = 32;
  const w = 1200; // SVG internal width (scaled via CSS)
  const h = height;
  const min = Math.min(...series);
  const max = Math.max(...series);
  const range = Math.max(1e-9, max - min);
  const stepX = (w - padding * 2) / (series.length - 1);

  const path = series
    .map((v, i) => {
      const x = padding + i * stepX;
      const y = padding + (h - padding * 2) * (1 - (v - min) / range);
      return `${i === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(" ");

  const yTicks = 4;
  const tickVals = Array.from({ length: yTicks + 1 }, (_, i) => min + (range * i) / yTicks);

  return (
    <div className="panel">
      <div className="panel-header">
        <h2>{title}</h2>
      </div>
      <div className="panel-body chart-wrap">
        <svg className="chart" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img" aria-label={`${title} line chart`}>
          {/* Grid */}
          {tickVals.map((tv, i) => {
            const y = padding + (h - padding * 2) * (1 - (tv - min) / range);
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
          <path d={path} className="line draw" pathLength="1" />
          {/* End marker dot */}
          {series.length > 0 && (
            (() => {
              const i = series.length - 1;
              const x = padding + i * stepX;
              const y = padding + (h - padding * 2) * (1 - (series[i] - min) / range);
              return <circle cx={x} cy={y} r={4} className="dot pulse" />;
            })()
          )}
          {/* Y labels */}
          {tickVals.map((tv, i) => {
            const y = padding + (h - padding * 2) * (1 - (tv - min) / range);
            return (
              <text key={i} x={8} y={y + 4} className="axis-text">
                {tv.toFixed(2)}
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
  { id: "t3", label: "Most Active", type: "table", element: <DataTable title="Most Active" rows={active} /> },
  { id: "c1", label: "HBL", type: "chart", element: <SvgLineChart title="HBL — Price" series={chartSeries.HBL} /> },
  { id: "c2", label: "OGDC", type: "chart", element: <SvgLineChart title="OGDC — Price" series={chartSeries.OGDC} /> },
  { id: "c3", label: "PPL", type: "chart", element: <SvgLineChart title="PPL — Price" series={chartSeries.PPL} /> },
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
          <button
            className="theme-toggle"
            onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
            aria-label="Toggle light/dark mode"
            title="Toggle theme"
          >
            <span className="toggle-dot" />
            <span className="toggle-label">{theme === "dark" ? "Dark" : "Light"}</span>
          </button>
        </div>
      </div>

      {/* Tab Bar */}
      <header className="tabbar" role="tablist" aria-label="Stocks Views">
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
        <div className="footer-right">v1.1</div>
      </footer>
    </div>
  );
}

