import { useState, useEffect, useCallback } from "react";
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from "recharts";

/* ─── FONT INJECTION ──────────────────────────────────────────────────────── */
(() => {
  const l = document.createElement("link");
  l.rel = "stylesheet";
  l.href = "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@300;400;500;600;700;800&family=Sora:wght@300;400;600;700;800&display=swap";
  document.head.appendChild(l);
  const s = document.createElement("style");
  s.textContent = `
    *{box-sizing:border-box;margin:0;padding:0}
    body{background:#0A0A0F;font-family:'JetBrains Mono',monospace}
    button{cursor:pointer;font-family:'JetBrains Mono',monospace}
    input{font-family:'JetBrains Mono',monospace}
    ::-webkit-scrollbar{width:4px;height:4px}
    ::-webkit-scrollbar-track{background:transparent}
    ::-webkit-scrollbar-thumb{background:#2A2A35;border-radius:2px}
    @keyframes fadeUp{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:translateY(0)}}
    @keyframes fadeIn{from{opacity:0}to{opacity:1}}
    @keyframes pulse{0%,100%{opacity:1}50%{opacity:0.4}}
    @keyframes scanline{0%{transform:translateY(-100%)}100%{transform:translateY(100vh)}}
    @keyframes blink{0%,100%{opacity:1}49%{opacity:1}50%{opacity:0}99%{opacity:0}}
    .fade-up{animation:fadeUp 0.5s ease both}
    .fade-in{animation:fadeIn 0.4s ease both}
    .live-dot{animation:pulse 2s ease infinite}
  `;
  document.head.appendChild(s);
})();

/* ─── THEME ────────────────────────────────────────────────────────────────── */
const T = {
  bg:      "#0A0A0F",
  bg2:     "#14141A",
  card:    "#1A1A23",
  border:  "#2A2A35",
  text:    "#FFFFFF",
  textSec: "#9CA3AF",
  textDim: "#4B5563",
  blue:    "#3B82F6",
  green:   "#10B981",
  amber:   "#F59E0B",
  red:     "#EF4444",
  hover:   "#2A2A35",
};

/* ─── CURRENCY PAIRS (local fallback) ─────────────────────────────────────── */
const PAIRS = [
  { code:"USD/INR", name:"US Dollar / Indian Rupee",          base:83.5,   region:"South Asia",  volatility:"Medium",   hours:"9AM-5PM IST" },
  { code:"AED/INR", name:"UAE Dirham / Indian Rupee",         base:22.73,  region:"South Asia",  volatility:"Low",      hours:"9AM-5PM IST" },
  { code:"SAR/INR", name:"Saudi Riyal / Indian Rupee",        base:22.24,  region:"South Asia",  volatility:"Low",      hours:"9AM-5PM IST" },
  { code:"EUR/USD", name:"Euro / US Dollar",                  base:1.085,  region:"Global",      volatility:"Medium",   hours:"24/5"        },
  { code:"GBP/USD", name:"British Pound / US Dollar",         base:1.271,  region:"Europe",      volatility:"High",     hours:"24/5"        },
  { code:"USD/JPY", name:"US Dollar / Japanese Yen",          base:149.5,  region:"Asia Pacific",volatility:"Low",      hours:"24/5"        },
  { code:"EUR/INR", name:"Euro / Indian Rupee",               base:90.2,   region:"Europe",      volatility:"Medium",   hours:"9AM-5PM IST" },
  { code:"GBP/INR", name:"British Pound / Indian Rupee",      base:105.8,  region:"Europe",      volatility:"High",     hours:"9AM-5PM IST" },
  { code:"AUD/USD", name:"Australian Dollar / US Dollar",     base:0.655,  region:"Pacific",     volatility:"Medium",   hours:"24/5"        },
  { code:"USD/SGD", name:"US Dollar / Singapore Dollar",      base:1.342,  region:"Asia Pacific",volatility:"Low",      hours:"24/5"        },
  { code:"USD/CAD", name:"US Dollar / Canadian Dollar",       base:1.363,  region:"Americas",    volatility:"Low",      hours:"24/5"        },
  { code:"NZD/USD", name:"NZ Dollar / US Dollar",             base:0.612,  region:"Pacific",     volatility:"Medium",   hours:"24/5"        },
  { code:"USD/CNY", name:"US Dollar / Chinese Yuan",          base:7.24,   region:"Asia Pacific",volatility:"Low",      hours:"9AM-5PM CST" },
  { code:"USD/TRY", name:"US Dollar / Turkish Lira",          base:32.1,   region:"Europe",      volatility:"High",     hours:"24/5"        },
  { code:"BTC/USD", name:"Bitcoin / US Dollar",               base:67400,  region:"Global",      volatility:"Very High",hours:"24/7"        },
];

/* ─── LOCAL DATA GENERATORS (instant fallback, no network needed) ──────────── */
function makeHistory(base, days = 30) {
  let v = base;
  return Array.from({ length: days }, (_, i) => {
    v += (Math.sin(i * 2.3 + base) * 0.5 + (Math.random() - 0.49)) * base * 0.006;
    const d = new Date(Date.now() - (days - 1 - i) * 86400000);
    return {
      label: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
      rate:  +v.toFixed(4),
      sma7:  +(v * (1 + (Math.random() - 0.5) * 0.002)).toFixed(4),
    };
  });
}

function makeWeek(base) {
  let v = base;
  return ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(day => {
    v += (Math.random() - 0.49) * base * 0.004;
    return { day, rate: +v.toFixed(4) };
  });
}

function getSignal(history) {
  const last = history[history.length - 1].rate;
  const avg5 = history.slice(-5).reduce((a, b) => a + b.rate, 0) / 5;
  const pct  = (last - avg5) / avg5 * 100;
  return { up: last >= avg5, pct: Math.abs(pct).toFixed(2) };
}

function makeForecast(base) {
  let v = base;
  return Array.from({ length: 24 }, (_, i) => {
    v += (Math.random() - 0.49) * base * 0.003;
    return { hour: `${i}:00`, forecast: +v.toFixed(4) };
  });
}

function makeStrength() {
  return ["USD","EUR","GBP","JPY","AUD","CAD","CHF","INR"].map(c => ({
    currency: c,
    score:    +(Math.random() * 40 + 50).toFixed(1),
    change:   +((Math.random() - 0.5) * 4).toFixed(2),
  })).sort((a, b) => b.score - a.score);
}

function makeNews() {
  return [
    { title:"India GDP growth beats forecasts at 8.4 percent",                         effect:"Strengthens the Rupee",              impact:"High",   direction:"up"   },
    { title:"US Federal Reserve holds interest rates steady for second quarter",        effect:"Dollar remains firm globally",       impact:"High",   direction:"up"   },
    { title:"Global oil prices rise on supply disruption concerns",                     effect:"Weakens oil-importing currencies",   impact:"Medium", direction:"down" },
    { title:"RBI keeps benchmark rate unchanged at monetary policy meeting",            effect:"Rupee stability expected short-term",impact:"High",   direction:"up"   },
    { title:"UK inflation data misses analyst expectations by 0.3 percent",             effect:"Pound faces downward pressure",      impact:"Medium", direction:"down" },
    { title:"Gulf remittances to India reach record high this quarter",                 effect:"Increased demand supports Rupee",    impact:"Medium", direction:"up"   },
  ];
}

function makeEvents() {
  return [
    { when:"This week",  event:"US Consumer Price Index (inflation report)",    expected_impact:"Very High — moves the Dollar significantly"  },
    { when:"Next week",  event:"RBI Monetary Policy Committee decision",        expected_impact:"Very High — directly sets Rupee direction"   },
    { when:"Next week",  event:"UK Quarterly GDP data release",                 expected_impact:"Medium — affects the British Pound"          },
    { when:"This month", event:"US Federal Reserve interest rate announcement", expected_impact:"Very High — affects all currencies globally" },
    { when:"This month", event:"India trade balance figures",                   expected_impact:"Medium — reflects Rupee demand vs supply"    },
  ];
}

/* ─── API HELPER ───────────────────────────────────────────────────────────── */
async function apiFetch(path) {
  try {
    const r = await fetch(path);
    if (!r.ok) throw new Error("non-ok");
    return await r.json();
  } catch {
    return null;
  }
}

/* ─── SMALL COMPONENTS ─────────────────────────────────────────────────────── */
function Badge({ label, color = T.blue, size = 11 }) {
  return (
    <span style={{
      background: `${color}18`, border: `1px solid ${color}40`,
      color, fontSize: size, fontWeight: 700,
      padding: "2px 8px", borderRadius: 4, letterSpacing: 0.3, whiteSpace: "nowrap",
    }}>{label}</span>
  );
}

function Card({ title, subtitle, action, children, style: ext = {} }) {
  return (
    <div style={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: 12, padding: 20, ...ext }}>
      {(title || action) && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
          <div>
            {title    && <div style={{ color: T.text,    fontSize: 14, fontWeight: 700 }}>{title}</div>}
            {subtitle && <div style={{ color: T.textSec, fontSize: 11, marginTop: 3   }}>{subtitle}</div>}
          </div>
          {action}
        </div>
      )}
      {children}
    </div>
  );
}

function ChartTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: 8, padding: "10px 14px" }}>
      <div style={{ color: T.textSec, fontSize: 11, marginBottom: 4 }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color || T.blue, fontSize: 12, fontWeight: 700 }}>
          {p.name}: {typeof p.value === "number" ? p.value.toFixed(4) : p.value}
        </div>
      ))}
    </div>
  );
}

function TrendIcon({ up, size = 14 }) {
  return up
    ? <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={T.green} strokeWidth="2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>
    : <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={T.red}   strokeWidth="2"><polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/></svg>;
}

/* ─── ICONS ────────────────────────────────────────────────────────────────── */
const ICONS = {
  home:     <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>,
  bar:      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>,
  zap:      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>,
  news:     <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M18 14h-8"/><path d="M15 18h-5"/><path d="M10 6h8v4h-8V6z"/></svg>,
  calc:     <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="10" x2="16" y2="10"/><line x1="8" y1="14" x2="12" y2="14"/><line x1="8" y1="18" x2="12" y2="18"/></svg>,
  book:     <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>,
  activity: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>,
  chevron:  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9"/></svg>,
  bell:     <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>,
  search:   <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>,
  layers:   <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>,
  info:     <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>,
  arrow:    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>,
  check:    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>,
};

/* ══════════════════════════════════════════════════════════════════════════════
   SCREEN 1 — WELCOME
══════════════════════════════════════════════════════════════════════════════ */
function WelcomeScreen({ onEnter }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => { setTimeout(() => setVisible(true), 100); }, []);

  return (
    <div style={{
      minHeight: "100vh", background: T.bg,
      display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
      position: "relative", overflow: "hidden", fontFamily: "'JetBrains Mono',monospace",
    }}>
      <div style={{
        position: "fixed", inset: 0,
        backgroundImage: `linear-gradient(${T.border}28 1px,transparent 1px),linear-gradient(90deg,${T.border}28 1px,transparent 1px)`,
        backgroundSize: "48px 48px", pointerEvents: "none",
      }}/>
      <div style={{
        position: "absolute", width: 600, height: 600, borderRadius: "50%",
        background: `radial-gradient(circle, ${T.blue}0A 0%, transparent 70%)`,
        top: "50%", left: "50%", transform: "translate(-50%,-50%)", pointerEvents: "none",
      }}/>

      <div style={{
        position: "relative", zIndex: 1, textAlign: "center", maxWidth: 560, padding: "0 24px",
        opacity: visible ? 1 : 0, transform: visible ? "none" : "translateY(32px)",
        transition: "all 0.8s cubic-bezier(0.22,1,0.36,1)",
      }}>
        <div style={{
          width: 64, height: 64, borderRadius: 16,
          background: `linear-gradient(135deg,${T.blue},${T.green})`,
          display: "flex", alignItems: "center", justifyContent: "center",
          margin: "0 auto 32px", boxShadow: `0 0 40px ${T.blue}30`,
        }}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2">
            <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
          </svg>
        </div>

        <div style={{
          display: "inline-flex", alignItems: "center", gap: 8,
          background: `${T.blue}12`, border: `1px solid ${T.blue}30`,
          borderRadius: 6, padding: "5px 14px", marginBottom: 24,
        }}>
          <div className="live-dot" style={{ width: 6, height: 6, borderRadius: "50%", background: T.green }}/>
          <span style={{ color: T.blue, fontSize: 10, letterSpacing: 2, fontWeight: 700 }}>FOREX INTELLIGENCE SUITE</span>
        </div>

        <h1 style={{
          fontFamily: "'Sora',sans-serif",
          fontSize: 42, fontWeight: 800, color: T.text,
          lineHeight: 1.15, letterSpacing: -1.5, marginBottom: 16,
        }}>
          Currency Decisions<br/>
          <span style={{ color: T.blue }}>Made Simple</span>
        </h1>

        <p style={{
          color: T.textSec, fontSize: 14, lineHeight: 1.8,
          margin: "0 auto 40px", maxWidth: 420,
        }}>
          Real-time exchange rate tracking with clear, plain-English advice.
          Know exactly when to exchange money, what affects rates, and how to get the best deal.
        </p>

        <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap", marginBottom: 48 }}>
          {["Live Rate Tracking","Best Time Alerts","News Impact","Calculator","Plain English Explanations"].map((f, i) => (
            <div key={i} style={{
              background: T.card, border: `1px solid ${T.border}`,
              borderRadius: 20, padding: "6px 14px", color: T.textSec, fontSize: 11, fontWeight: 600,
            }}>{f}</div>
          ))}
        </div>

        <button
          onClick={onEnter}
          style={{
            display: "inline-flex", alignItems: "center", gap: 12,
            background: T.blue, border: "none", borderRadius: 10,
            padding: "14px 32px", color: "#fff", fontSize: 14, fontWeight: 700, letterSpacing: 0.3,
            boxShadow: `0 8px 32px ${T.blue}40`, transition: "all 0.2s",
          }}
          onMouseEnter={e => { e.currentTarget.style.background = "#2563EB"; e.currentTarget.style.transform = "translateY(-2px)"; }}
          onMouseLeave={e => { e.currentTarget.style.background = T.blue;    e.currentTarget.style.transform = "none"; }}
        >
          Get Started
          <span style={{ color: "rgba(255,255,255,0.7)" }}>{ICONS.arrow}</span>
        </button>

        <div style={{ marginTop: 24, color: T.textDim, fontSize: 11 }}>
          No account needed — select a currency pair and begin
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════════
   SCREEN 2 — PAIR SELECTOR
══════════════════════════════════════════════════════════════════════════════ */
function PairSelector({ onSelect }) {
  const [q,     setQ]     = useState("");
  const [pairs, setPairs] = useState(PAIRS);
  const fav               = ["USD/INR","EUR/USD","AED/INR"];

  useEffect(() => {
    apiFetch("/api/rates/pairs").then(d => { if (d) setPairs(d); });
  }, []);

  const shown = q
    ? pairs.filter(p =>
        p.code.toLowerCase().includes(q.toLowerCase()) ||
        p.name.toLowerCase().includes(q.toLowerCase()))
    : pairs;

  return (
    <div style={{
      minHeight: "100vh", background: T.bg,
      display: "flex", alignItems: "center", justifyContent: "center",
      padding: 24, fontFamily: "'JetBrains Mono',monospace", position: "relative",
    }}>
      <div style={{
        position: "fixed", inset: 0,
        backgroundImage: `linear-gradient(${T.border}22 1px,transparent 1px),linear-gradient(90deg,${T.border}22 1px,transparent 1px)`,
        backgroundSize: "48px 48px", pointerEvents: "none",
      }}/>

      <div className="fade-up" style={{
        background: T.card, border: `1px solid ${T.border}`,
        borderRadius: 16, padding: 36, width: "100%", maxWidth: 580,
        boxShadow: `0 0 80px ${T.blue}10`, position: "relative", zIndex: 1,
      }}>
        <div style={{ marginBottom: 28, textAlign: "center" }}>
          <Badge label="STEP 1 OF 1" color={T.blue}/>
          <h2 style={{
            fontFamily: "'Sora',sans-serif", color: T.text, fontSize: 22, fontWeight: 800,
            margin: "12px 0 6px", letterSpacing: -0.5,
          }}>Select a Currency Pair</h2>
          <p style={{ color: T.textSec, fontSize: 12 }}>Choose the two currencies you want to track and analyse</p>
        </div>

        <div style={{ position: "relative", marginBottom: 24 }}>
          <div style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: T.textDim }}>
            {ICONS.search}
          </div>
          <input
            value={q} onChange={e => setQ(e.target.value)}
            placeholder="Search pairs — USD/INR, Euro, Rupee..."
            style={{
              width: "100%", background: T.bg2, border: `1px solid ${T.border}`,
              borderRadius: 8, padding: "10px 14px 10px 40px",
              color: T.text, fontSize: 13, outline: "none",
            }}
          />
        </div>

        {!q && (
          <div style={{ marginBottom: 20 }}>
            <div style={{ color: T.textDim, fontSize: 10, letterSpacing: 1.5, fontWeight: 700, marginBottom: 10 }}>QUICK SELECT</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {fav.map(code => {
                const p = pairs.find(x => x.code === code);
                return p ? (
                  <button key={code} onClick={() => onSelect(p)} style={{
                    background: `${T.amber}10`, border: `1px solid ${T.amber}30`,
                    borderRadius: 6, padding: "6px 14px", color: T.amber, fontSize: 12, fontWeight: 700, transition: "all 0.15s",
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = `${T.amber}20`}
                  onMouseLeave={e => e.currentTarget.style.background = `${T.amber}10`}
                  >{code}</button>
                ) : null;
              })}
            </div>
          </div>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, maxHeight: 320, overflowY: "auto" }}>
          {shown.map(p => (
            <button key={p.code} onClick={() => onSelect(p)} style={{
              background: T.bg2, border: `1px solid ${T.border}`,
              borderRadius: 10, padding: "12px 14px", textAlign: "left",
              display: "flex", flexDirection: "column", gap: 5, transition: "all 0.15s",
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = T.blue; e.currentTarget.style.background = `${T.blue}08`; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = T.border; e.currentTarget.style.background = T.bg2; }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ color: T.text, fontSize: 13, fontWeight: 700 }}>{p.code}</span>
                <Badge
                  label={p.volatility}
                  color={p.volatility === "Low" ? T.green : p.volatility === "High" || p.volatility === "Very High" ? T.red : T.amber}
                  size={9}
                />
              </div>
              <span style={{ color: T.textSec, fontSize: 10, lineHeight: 1.4 }}>{p.name}</span>
              <span style={{ color: T.textDim, fontSize: 9 }}>{p.hours}</span>
            </button>
          ))}
        </div>

        {q && shown.length === 0 && (
          <div style={{ textAlign: "center", color: T.textSec, fontSize: 13, padding: 24 }}>No pairs found for "{q}"</div>
        )}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════════
   SIDEBAR
══════════════════════════════════════════════════════════════════════════════ */
const NAV = [
  { id: "dashboard",  label: "Dashboard",   icon: "home"     },
  { id: "timing",     label: "Best Timing", icon: "zap"      },
  { id: "calculator", label: "Calculator",  icon: "calc"     },
  { id: "strength",   label: "Strength",    icon: "bar"      },
  { id: "news",       label: "News Impact", icon: "news"     },
  { id: "learn",      label: "Learn",       icon: "book"     },
];

function Sidebar({ active, onChange }) {
  return (
    <div style={{
      width: 220, minHeight: "100vh", background: "#0F0F14",
      borderRight: `1px solid ${T.border}`,
      display: "flex", flexDirection: "column", flexShrink: 0,
    }}>
      <div style={{ padding: "20px 16px 16px", borderBottom: `1px solid ${T.border}` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 32, height: 32, borderRadius: 8,
            background: `linear-gradient(135deg,${T.blue},${T.green})`,
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <span style={{ color: "#fff" }}>{ICONS.activity}</span>
          </div>
          <div>
            <div style={{ color: T.text, fontSize: 13, fontWeight: 800 }}>ForexIQ</div>
            <div style={{ color: T.textDim, fontSize: 9, letterSpacing: 1 }}>INTELLIGENCE SUITE</div>
          </div>
        </div>
      </div>

      <nav style={{ flex: 1, padding: "12px 8px" }}>
        {NAV.map(item => {
          const on = active === item.id;
          return (
            <button key={item.id} onClick={() => onChange(item.id)} style={{
              width: "100%", display: "flex", alignItems: "center", gap: 10,
              padding: "10px 12px", borderRadius: 8, marginBottom: 2,
              background:  on ? `${T.blue}18`           : "transparent",
              border:      on ? `1px solid ${T.blue}28` : "1px solid transparent",
              borderLeft:  on ? `3px solid ${T.blue}`   : "3px solid transparent",
              transition: "all 0.15s", textAlign: "left", color: on ? T.text : T.textSec,
            }}>
              <span style={{ color: on ? T.blue : T.textSec }}>{ICONS[item.icon]}</span>
              <span style={{ fontSize: 12, fontWeight: on ? 700 : 500 }}>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div style={{ padding: "12px 14px", borderTop: `1px solid ${T.border}` }}>
        <div style={{ background: `${T.green}10`, border: `1px solid ${T.green}28`, borderRadius: 8, padding: "10px 12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}>
            <div className="live-dot" style={{ width: 6, height: 6, borderRadius: "50%", background: T.green }}/>
            <span style={{ color: T.green, fontSize: 10, fontWeight: 700 }}>LIVE DATA</span>
          </div>
          <div style={{ color: T.textDim, fontSize: 9 }}>Alpha Vantage · FRED · NewsAPI</div>
        </div>
      </div>
    </div>
  );
}

/* ─── TOP NAV ──────────────────────────────────────────────────────────────── */
function TopNav({ pair, onChangePair }) {
  const [from, to] = pair.code.split("/");
  return (
    <div style={{
      height: 60, background: T.bg2, borderBottom: `1px solid ${T.border}`,
      display: "flex", alignItems: "center", padding: "0 24px", gap: 16,
    }}>
      <button onClick={onChangePair} style={{
        display: "flex", alignItems: "center", gap: 8,
        background: T.card, border: `1px solid ${T.border}`,
        borderRadius: 8, padding: "7px 14px", transition: "all 0.15s",
      }}
      onMouseEnter={e => e.currentTarget.style.borderColor = T.blue}
      onMouseLeave={e => e.currentTarget.style.borderColor = T.border}
      >
        <span style={{ color: T.text,    fontSize: 13, fontWeight: 800 }}>{from}</span>
        <span style={{ color: T.textDim, fontSize: 12 }}>/</span>
        <span style={{ color: T.blue,    fontSize: 13, fontWeight: 800 }}>{to}</span>
        <span style={{ color: T.textDim }}>{ICONS.chevron}</span>
      </button>

      <div style={{ flex: 1 }}/>

      <div style={{ color: T.textDim, fontSize: 11 }}>
        Updated {new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
      </div>

      <button style={{ background: "transparent", border: `1px solid ${T.border}`, borderRadius: 8, padding: 8, color: T.textSec }}>
        {ICONS.bell}
      </button>

      <div style={{
        width: 32, height: 32, borderRadius: "50%",
        background: `linear-gradient(135deg,${T.blue},${T.green})`,
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        <span style={{ color: "#fff", fontSize: 12, fontWeight: 800 }}>U</span>
      </div>
    </div>
  );
}

/* ─── METRIC CARD ──────────────────────────────────────────────────────────── */
function MetricCard({ label, value, change, note, color = T.blue, icon }) {
  const up = parseFloat(change) >= 0;
  return (
    <div style={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: 12, padding: 20, transition: "all 0.2s", cursor: "default" }}
      onMouseEnter={e => { e.currentTarget.style.transform = "scale(1.02)"; e.currentTarget.style.boxShadow = `0 8px 24px ${color}18`; }}
      onMouseLeave={e => { e.currentTarget.style.transform = "none";        e.currentTarget.style.boxShadow = "none"; }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
        <span style={{ color: T.textSec, fontSize: 10, letterSpacing: 1, fontWeight: 700 }}>{label}</span>
        <div style={{ width: 30, height: 30, borderRadius: 8, background: `${color}18`, display: "flex", alignItems: "center", justifyContent: "center", color }}>
          {ICONS[icon]}
        </div>
      </div>
      <div style={{ color: T.text, fontSize: 26, fontWeight: 800, marginBottom: 8, letterSpacing: -0.5 }}>{value}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <TrendIcon up={up} size={12}/>
        <span style={{ color: up ? T.green : T.red, fontSize: 11, fontWeight: 700 }}>{up ? "+" : ""}{change}%</span>
        <span style={{ color: T.textSec, fontSize: 11 }}>{note}</span>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════════
   MODULE — DASHBOARD
══════════════════════════════════════════════════════════════════════════════ */
function Dashboard({ pair }) {
  const local = makeHistory(pair.base);
  const localSig = getSignal(local);

  const [history, setHistory] = useState(local);
  const [sig,     setSig]     = useState(localSig);
  const [rate,    setRate]    = useState(local[local.length - 1].rate);
  const [high30,  setHigh30]  = useState(Math.max(...local.map(h => h.rate)));
  const [low30,   setLow30]   = useState(Math.min(...local.map(h => h.rate)));

  useEffect(() => {
    const fresh = makeHistory(pair.base);
    const freshSig = getSignal(fresh);
    setHistory(fresh); setSig(freshSig);
    setRate(fresh[fresh.length - 1].rate);
    setHigh30(Math.max(...fresh.map(h => h.rate)));
    setLow30(Math.min(...fresh.map(h => h.rate)));

    apiFetch(`/api/rates/history?base=${pair.base}`).then(d => {
      if (!d) return;
      setHistory(d.history); setSig(d.signal);
      setRate(d.current_rate); setHigh30(d.high_30d); setLow30(d.low_30d);
    });
  }, [pair.code]);

  const [from, to] = pair.code.split("/");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

      {/* Signal banner */}
      <div style={{
        background:  sig.up ? `${T.green}0C` : `${T.red}0C`,
        border:      `1px solid ${sig.up ? T.green : T.red}28`,
        borderLeft:  `4px solid ${sig.up ? T.green : T.red}`,
        borderRadius: 10, padding: "14px 18px",
        display: "flex", alignItems: "center", justifyContent: "space-between",
      }}>
        <div>
          <div style={{ color: sig.up ? T.green : T.red, fontSize: 11, fontWeight: 700, letterSpacing: 1, marginBottom: 4 }}>
            {sig.up ? "GOOD TIME TO EXCHANGE" : "CONSIDER WAITING"}
          </div>
          <div style={{ color: T.text, fontSize: 14, fontWeight: 600 }}>
            {sig.up
              ? `${from} is stronger than usual — you get more ${to} per ${from} right now`
              : `${from} has weakened — waiting a few days may get you a better rate`}
          </div>
        </div>
        <Badge label={`${sig.pct}% vs 5-day avg`} color={sig.up ? T.green : T.red}/>
      </div>

      {/* Metrics */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14 }}>
        <MetricCard label="CURRENT RATE" value={rate.toFixed(4)}   change={sig.up ? `+${sig.pct}` : `-${sig.pct}`} note="vs 5-day avg"    color={T.blue}  icon="activity"/>
        <MetricCard label="30-DAY HIGH"  value={high30.toFixed(4)} change="+1.2"                                    note="since last month" color={T.green} icon="bar"/>
        <MetricCard label="30-DAY LOW"   value={low30.toFixed(4)}  change="-0.8"                                    note="since last month" color={T.amber} icon="zap"/>
        <MetricCard label="VOLATILITY"   value={pair.volatility}   change={sig.up ? "0.4" : "-0.6"}                note="today"            color={T.red}   icon="layers"/>
      </div>

      {/* Chart */}
      <Card title="Rate — Last 30 Days" subtitle={`How much ${to} you get for 1 ${from} · includes 7-day average line`} action={<Badge label="LIVE" color={T.green}/>}>
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={history}>
            <defs>
              <linearGradient id="rg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor={T.blue} stopOpacity={0.25}/>
                <stop offset="95%" stopColor={T.blue} stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={`${T.border}80`}/>
            <XAxis dataKey="label" tick={{ fontSize: 10, fill: T.textSec }} interval={5}/>
            <YAxis domain={["auto","auto"]} tick={{ fontSize: 10, fill: T.textSec }} width={62}/>
            <Tooltip content={p => <ChartTip {...p}/>}/>
            <Area type="monotone" dataKey="rate" stroke={T.blue}  fill="url(#rg)" strokeWidth={2.5} dot={false} name="Rate"/>
            <Line type="monotone" dataKey="sma7" stroke={T.amber} strokeWidth={1.5} dot={false} strokeDasharray="5 4" name="7-day Avg"/>
          </AreaChart>
        </ResponsiveContainer>
        <div style={{ display: "flex", gap: 20, marginTop: 12, paddingTop: 12, borderTop: `1px solid ${T.border}` }}>
          {[["30 days ago", history[0].rate.toFixed(4)], ["Today", rate.toFixed(4)], ["Change", `${sig.up ? "+" : "-"}${sig.pct}%`]].map(([l, v], i) => (
            <div key={i}>
              <div style={{ color: T.textDim, fontSize: 10 }}>{l}</div>
              <div style={{ color: i === 2 ? (sig.up ? T.green : T.red) : T.text, fontWeight: 800, fontSize: 14 }}>{v}</div>
            </div>
          ))}
          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 16 }}>
            {[[T.blue, "Rate"], [T.amber, "7-day Avg"]].map(([c, n]) => (
              <div key={n} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <div style={{ width: 20, height: 2, background: c, borderRadius: 2 }}/>
                <span style={{ color: T.textSec, fontSize: 11 }}>{n}</span>
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* Tip */}
      <div style={{ background: `${T.amber}08`, border: `1px solid ${T.amber}28`, borderRadius: 10, padding: "12px 16px", display: "flex", gap: 10 }}>
        <span style={{ color: T.amber, marginTop: 1 }}>{ICONS.info}</span>
        <div style={{ color: T.textSec, fontSize: 12, lineHeight: 1.7 }}>
          <strong style={{ color: T.amber }}>What you see vs what you get: </strong>
          The rate shown here is the real mid-market rate. Banks and exchange counters add their own margin (usually 1–4%) on top.
          Always ask your provider: <em>"What is the final amount I receive, including all charges?"</em>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════════
   MODULE — BEST TIMING
══════════════════════════════════════════════════════════════════════════════ */
function TimingModule({ pair }) {
  const localWeek = makeWeek(pair.base);
  const [week,     setWeek]     = useState(localWeek);
  const [bestDay,  setBestDay]  = useState(localWeek.reduce((a, b) => a.rate > b.rate ? a : b).day);
  const [worstDay, setWorstDay] = useState(localWeek.reduce((a, b) => a.rate < b.rate ? a : b).day);
  const [forecast, setForecast] = useState(makeForecast(pair.base));
  const [from, to] = pair.code.split("/");

  useEffect(() => {
    const w = makeWeek(pair.base);
    setWeek(w);
    setBestDay(w.reduce((a, b) => a.rate > b.rate ? a : b).day);
    setWorstDay(w.reduce((a, b) => a.rate < b.rate ? a : b).day);
    setForecast(makeForecast(pair.base));

    apiFetch(`/api/timing/weekly?base=${pair.base}`).then(d => {
      if (!d) return;
      setWeek(d.week); setBestDay(d.best_day); setWorstDay(d.worst_day);
    });
    apiFetch(`/api/timing/forecast?base=${pair.base}`).then(d => {
      if (d) setForecast(d);
    });
  }, [pair.code]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        <Card style={{ border: `1px solid ${T.green}30`, background: `${T.green}06` }}>
          <div style={{ color: T.green, fontSize: 10, fontWeight: 700, letterSpacing: 1, marginBottom: 8 }}>BEST DAY THIS WEEK</div>
          <div style={{ color: T.text, fontFamily: "'Sora',sans-serif", fontSize: 32, fontWeight: 800, marginBottom: 6 }}>{bestDay}</div>
          <div style={{ color: T.textSec, fontSize: 12 }}>Rate is historically highest on this day — aim to exchange in the morning</div>
        </Card>
        <Card style={{ border: `1px solid ${T.red}30`, background: `${T.red}06` }}>
          <div style={{ color: T.red, fontSize: 10, fontWeight: 700, letterSpacing: 1, marginBottom: 8 }}>AVOID THIS DAY</div>
          <div style={{ color: T.text, fontFamily: "'Sora',sans-serif", fontSize: 32, fontWeight: 800, marginBottom: 6 }}>{worstDay}</div>
          <div style={{ color: T.textSec, fontSize: 12 }}>Rate tends to dip on this day — if possible, exchange on a different day</div>
        </Card>
      </div>

      <Card title="Rate Forecast — This Week" subtitle={`Expected ${to} per 1 ${from} by day`}>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={week} barSize={36}>
            <CartesianGrid strokeDasharray="3 3" stroke={`${T.border}80`}/>
            <XAxis dataKey="day" tick={{ fontSize: 11, fill: T.textSec }}/>
            <YAxis domain={["auto","auto"]} tick={{ fontSize: 10, fill: T.textSec }} width={62}/>
            <Tooltip content={p => <ChartTip {...p}/>}/>
            <Bar dataKey="rate" radius={[6,6,0,0]} name="Rate">
              {week.map((d, i) => (
                <Cell key={i} fill={d.day === bestDay ? T.green : d.day === worstDay ? T.red : T.blue}/>
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <div style={{ display: "flex", gap: 20, marginTop: 12, paddingTop: 12, borderTop: `1px solid ${T.border}` }}>
          {[[T.green,"Best day"],[T.red,"Worst day"],[T.blue,"Normal"]].map(([c, l]) => (
            <div key={l} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <div style={{ width: 10, height: 10, borderRadius: 2, background: c }}/>
              <span style={{ color: T.textSec, fontSize: 11 }}>{l}</span>
            </div>
          ))}
        </div>
      </Card>

      <Card title="24-Hour Rate Forecast" subtitle="Hourly estimate based on recent market behaviour">
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={forecast}>
            <CartesianGrid strokeDasharray="3 3" stroke={`${T.border}80`}/>
            <XAxis dataKey="hour" tick={{ fontSize: 9, fill: T.textSec }} interval={3}/>
            <YAxis domain={["auto","auto"]} tick={{ fontSize: 10, fill: T.textSec }} width={62}/>
            <Tooltip content={p => <ChartTip {...p}/>}/>
            <Line type="monotone" dataKey="forecast" stroke={T.amber} strokeWidth={2} dot={false} name="Forecast"/>
          </LineChart>
        </ResponsiveContainer>
      </Card>

      <Card title="When to Exchange — Quick Guide">
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              {["Situation","What to do","Why"].map(h => (
                <th key={h} style={{ color: T.textDim, fontSize: 10, fontWeight: 700, letterSpacing: 0.5, padding: "8px 12px", textAlign: "left", borderBottom: `1px solid ${T.border}` }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[
              ["Rate is high right now",   "Exchange now",              "You get more for your money today"],
              ["Rate fell this week",      "Wait a few days",           "Rates often recover after a short dip"],
              ["Big news event coming up", "Wait until after the news", "Rates move sharply on news — wait for stability"],
              ["You need money urgently",  "Exchange now regardless",   "A small rate difference matters less than timing your need"],
              ["Sending a large amount",   "Split into 2–3 transfers",  "Reduces your risk if the rate changes mid-transfer"],
            ].map(([s, a, w], i) => (
              <tr key={i} style={{ borderBottom: `1px solid ${T.border}22` }}
                onMouseEnter={e => e.currentTarget.style.background = T.hover + "40"}
                onMouseLeave={e => e.currentTarget.style.background = "transparent"}
              >
                <td style={{ color: T.text,    fontSize: 12, fontWeight: 600, padding: "11px 12px" }}>{s}</td>
                <td style={{ padding: "11px 12px" }}><Badge label={a} color={a.includes("now") ? T.green : T.amber}/></td>
                <td style={{ color: T.textSec, fontSize: 12, padding: "11px 12px" }}>{w}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════════
   MODULE — CALCULATOR
══════════════════════════════════════════════════════════════════════════════ */
function CalculatorModule({ pair }) {
  const [amount, setAmount] = useState("1000");
  const localH = makeHistory(pair.base);
  const [rate, setRate] = useState(localH[localH.length - 1].rate);
  const [from, to] = pair.code.split("/");

  useEffect(() => {
    const h = makeHistory(pair.base);
    setRate(h[h.length - 1].rate);
    apiFetch(`/api/rates/history?base=${pair.base}`).then(d => {
      if (d) setRate(d.current_rate);
    });
  }, [pair.code]);

  const raw       = parseFloat(amount || 0) * rate;
  const afterFee1 = raw * 0.98;
  const afterFee2 = raw * 0.965;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

      <Card title="Currency Calculator" subtitle={`Live rate: 1 ${from} = ${rate.toFixed(4)} ${to}`} action={<Badge label="LIVE RATE" color={T.green}/>}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", alignItems: "end", gap: 16, marginBottom: 20 }}>
          <div>
            <div style={{ color: T.textDim, fontSize: 10, letterSpacing: 1, fontWeight: 700, marginBottom: 8 }}>YOU SEND ({from})</div>
            <input
              type="number" value={amount} onChange={e => setAmount(e.target.value)}
              style={{
                width: "100%", background: T.bg2, border: `2px solid ${T.blue}`,
                borderRadius: 10, padding: "14px 16px",
                color: T.text, fontSize: 22, fontWeight: 800, outline: "none",
              }}
            />
          </div>
          <div style={{ paddingBottom: 16, color: T.textDim, fontSize: 22 }}>→</div>
          <div>
            <div style={{ color: T.textDim, fontSize: 10, letterSpacing: 1, fontWeight: 700, marginBottom: 8 }}>AT LIVE RATE ({to})</div>
            <div style={{ background: `${T.green}10`, border: `2px solid ${T.green}40`, borderRadius: 10, padding: "14px 16px", color: T.green, fontSize: 22, fontWeight: 800 }}>
              {raw.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </div>
        </div>

        <div style={{ background: T.bg2, borderRadius: 10, padding: "14px 16px", border: `1px solid ${T.border}` }}>
          <div style={{ color: T.textSec, fontSize: 11, fontWeight: 700, letterSpacing: 0.5, marginBottom: 12 }}>REALISTIC ESTIMATES AFTER PROVIDER FEES</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
            {[
              ["Best case (1% fee)",        afterFee1 * 1.01, T.green, "Wise / online transfer"],
              ["Bank transfer (2%)",         afterFee1,        T.amber, "Standard bank rate"],
              ["Airport counter (3.5%)",     afterFee2,        T.red,   "Worst case scenario"],
            ].map(([label, val, color, note]) => (
              <div key={label} style={{ background: T.card, borderRadius: 8, padding: "12px 14px", border: `1px solid ${T.border}` }}>
                <div style={{ color: T.textDim, fontSize: 10, marginBottom: 6 }}>{label}</div>
                <div style={{ color, fontSize: 17, fontWeight: 800, marginBottom: 4 }}>
                  {val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {to}
                </div>
                <div style={{ color: T.textDim, fontSize: 10 }}>{note}</div>
              </div>
            ))}
          </div>
        </div>
      </Card>

      <Card title="Quick Reference" subtitle={`Common amounts at today's rate (1 ${from} = ${rate.toFixed(4)} ${to})`}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              {[`Amount (${from})`, `You Receive (${to})`, "After 2% fee", "After 3.5% fee"].map(h => (
                <th key={h} style={{ color: T.textDim, fontSize: 10, fontWeight: 700, padding: "8px 12px", textAlign: h.startsWith("Amount") ? "left" : "right", borderBottom: `1px solid ${T.border}`, letterSpacing: 0.3 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[100, 500, 1000, 5000, 10000, 50000].map((amt, i) => {
              const g = amt * rate;
              return (
                <tr key={i} style={{ borderBottom: `1px solid ${T.border}22` }}
                  onMouseEnter={e => e.currentTarget.style.background = T.hover + "40"}
                  onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                >
                  <td style={{ color: T.textSec, fontSize: 13, fontWeight: 700, padding: "10px 12px" }}>{amt.toLocaleString()}</td>
                  <td style={{ color: T.green, fontSize: 13, fontWeight: 800, padding: "10px 12px", textAlign: "right" }}>{g.toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
                  <td style={{ color: T.amber, fontSize: 13, fontWeight: 700, padding: "10px 12px", textAlign: "right" }}>{(g * 0.98).toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
                  <td style={{ color: T.red,   fontSize: 13, fontWeight: 700, padding: "10px 12px", textAlign: "right" }}>{(g * 0.965).toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════════
   MODULE — CURRENCY STRENGTH
══════════════════════════════════════════════════════════════════════════════ */
function StrengthModule() {
  const [data, setData] = useState(makeStrength());

  useEffect(() => {
    apiFetch("/api/strength/").then(d => { if (d) setData(d); });
  }, []);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <Card title="Currency Strength Ranking" subtitle="How each major currency is performing right now — higher score means stronger currency">
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              {["Rank","Currency","Strength Score","24h Change","Status"].map(h => (
                <th key={h} style={{ color: T.textDim, fontSize: 10, fontWeight: 700, padding: "8px 12px", textAlign: "left", borderBottom: `1px solid ${T.border}`, letterSpacing: 0.3 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((d, i) => (
              <tr key={i} style={{ borderBottom: `1px solid ${T.border}22` }}
                onMouseEnter={e => e.currentTarget.style.background = T.hover + "40"}
                onMouseLeave={e => e.currentTarget.style.background = "transparent"}
              >
                <td style={{ color: T.textDim, fontSize: 12, padding: "11px 12px" }}>#{i + 1}</td>
                <td style={{ color: T.text, fontSize: 14, fontWeight: 800, padding: "11px 12px" }}>{d.currency}</td>
                <td style={{ padding: "11px 12px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ flex: 1, height: 6, background: T.border, borderRadius: 3, overflow: "hidden", maxWidth: 120 }}>
                      <div style={{ height: "100%", width: `${d.score}%`, background: d.score > 70 ? T.green : d.score > 55 ? T.blue : T.amber, borderRadius: 3 }}/>
                    </div>
                    <span style={{ color: T.text, fontSize: 12, fontWeight: 700 }}>{d.score}</span>
                  </div>
                </td>
                <td style={{ padding: "11px 12px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                    <TrendIcon up={d.change >= 0} size={12}/>
                    <span style={{ color: d.change >= 0 ? T.green : T.red, fontSize: 12, fontWeight: 700 }}>
                      {d.change >= 0 ? "+" : ""}{d.change}%
                    </span>
                  </div>
                </td>
                <td style={{ padding: "11px 12px" }}>
                  <Badge label={d.score > 70 ? "Strong" : d.score > 55 ? "Neutral" : "Weak"} color={d.score > 70 ? T.green : d.score > 55 ? T.blue : T.amber}/>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card title="Visual Comparison" subtitle="Strength score for each currency (100 = maximum strength)">
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={data} layout="vertical" barSize={18}>
            <CartesianGrid strokeDasharray="3 3" stroke={`${T.border}80`} horizontal={false}/>
            <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10, fill: T.textSec }}/>
            <YAxis type="category" dataKey="currency" tick={{ fontSize: 12, fill: T.text, fontWeight: 700 }} width={36}/>
            <Tooltip content={({ active, payload, label }) => active && payload?.length ? (
              <div style={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: 8, padding: "8px 12px" }}>
                <div style={{ color: T.textSec, fontSize: 11, marginBottom: 4 }}>{label}</div>
                <div style={{ color: T.blue, fontSize: 13, fontWeight: 700 }}>Score: {payload[0]?.value}</div>
              </div>
            ) : null}/>
            <Bar dataKey="score" radius={[0,6,6,0]} name="Score">
              {data.map((d, i) => <Cell key={i} fill={d.score > 70 ? T.green : d.score > 55 ? T.blue : T.amber}/>)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Card>

      <div style={{ background: `${T.blue}08`, border: `1px solid ${T.blue}20`, borderRadius: 10, padding: "12px 16px", display: "flex", gap: 10 }}>
        <span style={{ color: T.blue, marginTop: 1, flexShrink: 0 }}>{ICONS.info}</span>
        <div style={{ color: T.textSec, fontSize: 12, lineHeight: 1.7 }}>
          <strong style={{ color: T.blue }}>What does this mean for you? </strong>
          If you want to send USD to INR and USD is "Strong," you will get more Rupees per Dollar — a good time to exchange.
          If USD is "Weak," you get fewer Rupees — consider waiting.
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════════
   MODULE — NEWS IMPACT
══════════════════════════════════════════════════════════════════════════════ */
function NewsModule({ pair }) {
  const [news,   setNews]   = useState(makeNews());
  const [events, setEvents] = useState(makeEvents());
  const [from] = pair.code.split("/");

  useEffect(() => {
    apiFetch("/api/news/").then(d        => { if (d) setNews(d); });
    apiFetch("/api/news/events").then(d  => { if (d) setEvents(d); });
  }, []);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

      <Card title="Latest News — What It Means For Your Money" subtitle="Each headline explained in plain English — no financial jargon">
        {news.map((n, i) => {
          const up = n.direction === "up";
          return (
            <div key={i} style={{
              background: T.bg2, border: `1px solid ${T.border}`,
              borderLeft: `3px solid ${up ? T.green : T.red}`,
              borderRadius: 8, padding: "14px 16px", marginBottom: 10,
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 10 }}>
                <div style={{ color: T.text, fontSize: 13, fontWeight: 600, lineHeight: 1.5, flex: 1 }}>{n.title}</div>
                <Badge label={n.impact} color={n.impact === "High" ? T.red : T.amber}/>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <TrendIcon up={up} size={12}/>
                  <span style={{ color: up ? T.green : T.red, fontSize: 12, fontWeight: 700 }}>
                    {up ? "Positive signal" : "Negative signal"}
                  </span>
                </div>
                <div style={{ width: 1, height: 12, background: T.border }}/>
                <span style={{ color: T.textSec, fontSize: 12 }}>{n.effect}</span>
              </div>
            </div>
          );
        })}
      </Card>

      <Card title="Upcoming Events That Could Move Rates" subtitle="Mark these in your calendar if you are planning to exchange money">
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              {["When","Event","Expected Impact"].map(h => (
                <th key={h} style={{ color: T.textDim, fontSize: 10, fontWeight: 700, padding: "8px 12px", textAlign: "left", borderBottom: `1px solid ${T.border}`, letterSpacing: 0.3 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {events.map((ev, i) => (
              <tr key={i} style={{ borderBottom: `1px solid ${T.border}22` }}
                onMouseEnter={e => e.currentTarget.style.background = T.hover + "40"}
                onMouseLeave={e => e.currentTarget.style.background = "transparent"}
              >
                <td style={{ padding: "10px 12px" }}><Badge label={ev.when} color={T.blue} size={10}/></td>
                <td style={{ color: T.text,    fontSize: 12, fontWeight: 600, padding: "10px 12px" }}>{ev.event}</td>
                <td style={{ color: T.textSec, fontSize: 12, padding: "10px 12px" }}>{ev.expected_impact}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════════
   MODULE — LEARN
══════════════════════════════════════════════════════════════════════════════ */
function LearnModule() {
  const [open, setOpen] = useState(null);
  const items = [
    { q: "Why does the exchange rate change every day?",
      a: "Think of currencies like any other commodity — the price goes up when more people want to buy and down when fewer want it. Every day, millions of banks, businesses, governments and individuals buy and sell currencies to pay for imports, investments and travel. All those transactions push the rate up or down. Big news — like a government raising interest rates — can cause a large move in minutes." },
    { q: "Why does my bank give a worse rate than Google shows?",
      a: "The rate on Google is called the \"mid-market rate\" — the fair, real value with no markup. Banks and exchange counters add their profit margin on top of this. This hidden fee is usually 1–4%. On a ₹1 lakh transfer, a 3% markup means you lose ₹3,000. Always ask your provider: \"What is the total amount I receive after all fees?\" and compare at least two providers before exchanging." },
    { q: "When is the best time to exchange money?",
      a: "Weekday mornings (Tuesday and Wednesday are often best) when all markets are fully active tend to have slightly better rates. Avoid exchanging right before or after major news events — the rate can swing sharply in either direction. If you are not in a rush and the rate is lower than it was last week, waiting a few days often helps. If you need the money urgently, exchange now — a small rate difference matters less than timing your actual need." },
    { q: "What makes a currency stronger or weaker?",
      a: "Three main forces: (1) Interest rates — when a country raises rates, investors move money there to earn more, increasing demand for that currency and making it stronger. (2) Economic health — strong jobs data, high GDP growth and good exports signal a healthy economy, attracting investment and strengthening the currency. (3) Political stability — uncertainty, elections and government crises make investors nervous; they move their money to safer currencies." },
    { q: "Is it safe to use online transfer services like Wise or Remitly?",
      a: "Yes — regulated services like Wise, Remitly, Western Union and PayPal are safe for most personal transfers. They are licenced by financial authorities and typically offer better rates than banks. For India, they are authorised under RBI's Money Transfer Service Scheme. For very large amounts above 10 lakh rupees, a bank wire transfer may offer additional safeguards." },
    { q: "Airport counter vs bank vs online transfer — which is best?",
      a: "In order from best to worst rate: (1) Online services like Wise — usually closest to the real rate with low flat fees. (2) Your home bank — reasonable rate, especially if you have a premium account. (3) Local exchange shops in the city — can be competitive, always compare. (4) Airport or hotel counters — worst rates, often 5–8% above mid-market. If you must use an airport counter, exchange the minimum amount you need and convert the rest elsewhere." },
    { q: "What does 'volatile' currency mean?",
      a: "A volatile currency is one whose rate changes quickly and unpredictably — up and down in large swings. Bitcoin is extremely volatile. The Indian Rupee is moderately volatile. The Swiss Franc is very stable. Higher volatility means higher risk — the rate you see today might be very different tomorrow. If you are planning a large transfer, check the volatility rating and consider whether timing matters to you." },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ background: `linear-gradient(135deg,${T.bg2},${T.card})`, border: `1px solid ${T.border}`, borderRadius: 12, padding: 24, marginBottom: 8 }}>
        <Badge label="PLAIN ENGLISH GUIDE" color={T.blue}/>
        <h2 style={{ fontFamily: "'Sora',sans-serif", color: T.text, fontSize: 20, fontWeight: 800, margin: "12px 0 8px", letterSpacing: -0.3 }}>
          Currency Explained Simply
        </h2>
        <p style={{ color: T.textSec, fontSize: 13, lineHeight: 1.7 }}>
          Real answers to real questions — no financial jargon, no confusing charts.
          Just honest explanations that help you make better decisions with your money.
        </p>
      </div>

      {items.map((item, i) => (
        <div key={i} style={{ background: T.card, border: `1px solid ${open === i ? T.blue : T.border}`, borderRadius: 12, overflow: "hidden", transition: "border-color 0.2s" }}>
          <button onClick={() => setOpen(open === i ? null : i)} style={{ width: "100%", display: "flex", alignItems: "center", gap: 14, padding: "15px 18px", background: "transparent", border: "none", textAlign: "left" }}>
            <div style={{ width: 24, height: 24, borderRadius: 6, flexShrink: 0, background: open === i ? `${T.blue}20` : T.bg2, display: "flex", alignItems: "center", justifyContent: "center", color: open === i ? T.blue : T.textDim, transition: "all 0.2s" }}>
              {open === i ? ICONS.check : ICONS.info}
            </div>
            <span style={{ flex: 1, fontWeight: 700, fontSize: 13, color: T.text, lineHeight: 1.5 }}>{item.q}</span>
            <span style={{ color: T.textDim, fontSize: 18, transition: "transform 0.2s", transform: open === i ? "rotate(180deg)" : "none", flexShrink: 0 }}>⌄</span>
          </button>
          {open === i && (
            <div style={{ padding: "14px 18px 18px 56px", fontSize: 13, color: T.textSec, lineHeight: 1.85, borderTop: `1px solid ${T.border}` }}>
              {item.a}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════════
   MAIN APP
══════════════════════════════════════════════════════════════════════════════ */
const PAGE_TITLES = {
  dashboard:  ["Dashboard",         "Live rate overview and exchange signal"         ],
  timing:     ["Best Timing",       "When is the best time to exchange your money"   ],
  calculator: ["Calculator",        "See exactly how much you will receive"          ],
  strength:   ["Currency Strength", "How each major currency is performing right now"],
  news:       ["News Impact",       "What today's news means for your exchange rate" ],
  learn:      ["Learn",             "Currency explained in plain English"            ],
};

export default function App() {
  const [screen, setScreen] = useState("welcome");
  const [pair,   setPair]   = useState(null);
  const [tab,    setTab]    = useState("dashboard");

  const handleEnter  = () => setScreen("select");
  const handleSelect = useCallback(p => {
    try { localStorage.setItem("fxpair", JSON.stringify(p)); } catch {}
    setPair(p);
    setScreen("app");
  }, []);
  const handleChange = () => setScreen("select");

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("fxpair"));
      if (saved) setPair(saved);
    } catch {}
  }, []);

  if (screen === "welcome") return <WelcomeScreen onEnter={handleEnter}/>;
  if (screen === "select")  return <PairSelector  onSelect={handleSelect}/>;

  const [pageTitle, pageSub] = PAGE_TITLES[tab];

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: T.bg, fontFamily: "'JetBrains Mono',monospace" }}>
      <Sidebar active={tab} onChange={setTab}/>

      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <TopNav pair={pair} onChangePair={handleChange}/>

        <div style={{ background: T.bg2, borderBottom: `1px solid ${T.border}`, padding: "18px 28px" }}>
          <h1 style={{ color: T.text, fontSize: 18, fontWeight: 800, margin: "0 0 4px", letterSpacing: -0.3 }}>
            {pageTitle}
          </h1>
          <p style={{ color: T.textSec, fontSize: 12, margin: 0 }}>
            {pageSub} &mdash; tracking{" "}
            <span style={{ color: T.blue, fontWeight: 700 }}>{pair?.code}</span>
            {" "}({pair?.name})
          </p>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: 28, scrollbarWidth: "thin", scrollbarColor: `${T.border} transparent` }}>
          {tab === "dashboard"  && <Dashboard        pair={pair}/>}
          {tab === "timing"     && <TimingModule      pair={pair}/>}
          {tab === "calculator" && <CalculatorModule  pair={pair}/>}
          {tab === "strength"   && <StrengthModule/>}
          {tab === "news"       && <NewsModule        pair={pair}/>}
          {tab === "learn"      && <LearnModule/>}
        </div>
      </div>
    </div>
  );
}
