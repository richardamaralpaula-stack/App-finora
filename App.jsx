import React, { useState, useEffect, useMemo, useCallback, useRef, createContext, useContext } from "react";
import { PieChart, Pie, Cell, AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

/**
 * ══════════════════════════════════════════════════════════════
 * 1. DESIGN SYSTEM & TOKENS (Págs. 1-2, 8, 10 do PDF)
 * ══════════════════════════════════════════════════════════════
 */

const THEMES = {
  dark: {
    bg: "#05050f", surf: "#0d0d1e", txt: "#f0f0f8", sub: "#6e6e96", ac: "#7c6dfa", 
    gr: "#1fd4a0", rd: "#ff4f76", yw: "#fbbf24", s2: "#131326", s3: "#1a1a30", s4: "#20203a",
    G1: "linear-gradient(135deg,#7c6dfa,#b8adff)",
    G2: "linear-gradient(135deg,#1fd4a0,#38bdf8)",
    HERO: "linear-gradient(145deg,#120c38 0%,#0d0d1e 55%,#0a1525 100%)",
    bdr: "rgba(255,255,255,0.08)"
  },
  light: {
    bg: "#f1f1f8", surf: "#ffffff", txt: "#08081a", sub: "#5a5a80", ac: "#5a4de0", 
    gr: "#0cb885", rd: "#e83358", yw: "#d97706", s2: "#eaeaf5", s3: "#e0e0f0", s4: "#d4d4ec",
    G1: "linear-gradient(135deg,#7c6dfa,#b8adff)",
    G2: "linear-gradient(135deg,#0cb885,#38bdf8)",
    HERO: "linear-gradient(145deg, #ffffff 0%, #f1f1f8 100%)",
    bdr: "rgba(0,0,0,0.06)"
  }
};

const CAT_C = { "Alimentação": "#fb923c", "Transporte": "#38bdf8", "Moradia": "#7c6dfa", "Saúde": "#1fd4a0", "Lazer": "#f472b6" };
const CAT_I = { "Alimentação": "🍔", "Transporte": "🚗", "Moradia": "🏠", "Saúde": "💊", "Lazer": "🎭" };

/**
 * ══════════════════════════════════════════════════════════════
 * 2. MOTORES DE CÁLCULO E SEGURANÇA (Págs. 1, 5-7, 12 do PDF)
 * ══════════════════════════════════════════════════════════════
 */

const SECURITY = {
  // Substituindo btoa por SHA-256 real (Profissional)
  hash: async (pin) => {
    const encoder = new TextEncoder();
    const data = encoder.encode(pin + "finora_secure_salt_2024");
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
  }
};

const formatters = {
  currency: (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0),
  percent: (a, b) => b > 0 ? (a / b) * 100 : 0,
  date: (d) => new Date(d).toLocaleDateString('pt-BR')
};

const cycleEngine = {
  getRange: (user) => {
    const now = new Date();
    const startDay = parseInt(user?.cycleStartDay) || 1;
    let start = new Date(now.getFullYear(), now.getMonth(), startDay, 0, 0, 0);
    if (now.getDate() < startDay) start.setMonth(start.getMonth() - 1);
    let end = new Date(start);
    end.setMonth(end.getMonth() + 1);
    end.setDate(end.getDate() - 1);
    end.setHours(23, 59, 59);
    return { start, end };
  }
};

/**
 * ══════════════════════════════════════════════════════════════
 * 3. COMPONENTES PRIMITIVOS (Págs. 9-11 do PDF)
 * ══════════════════════════════════════════════════════════════
 */

const Card = ({ children, style, onClick }) => {
  const { t } = useApp();
  return (
    <div onClick={onClick} style={{ 
      background: t.surf, borderRadius: 24, padding: 20, marginBottom: 16,
      border: `1px solid ${t.bdr}`, boxShadow: "0 4px 12px rgba(0,0,0,0.03)", ...style 
    }}>{children}</div>
  );
};

const Btn = ({ children, variant="primary", full, onClick, style, disabled }) => {
  const { t } = useApp();
  const variants = {
    primary: { background: t.G1, color: "#fff" },
    secondary: { background: t.s2, color: t.txt },
    danger: { background: t.rd + "15", color: t.rd },
    ghost: { background: 'transparent', color: t.sub }
  };
  return (
    <button onClick={onClick} disabled={disabled} style={{
      width: full ? '100%' : 'auto', padding: '14px 20px', borderRadius: 16,
      fontWeight: 700, border: 'none', cursor: 'pointer', opacity: disabled ? 0.5 : 1,
      transition: '0.2s', ...variants[variant], ...style
    }}>{children}</button>
  );
};

const PBar = ({ value, color, height = 6 }) => {
  const { t } = useApp();
  return (
    <div style={{ width: '100%', height, background: t.s2, borderRadius: 10, overflow: 'hidden' }}>
      <div style={{ width: `${Math.min(value, 100)}%`, height: '100%', background: color, borderRadius: 10, transition: '0.5s' }} />
    </div>
  );
};

/**
 * ══════════════════════════════════════════════════════════════
 * 4. GERENCIAMENTO DE ESTADO CENTRALIZADO (O CÉREBRO)
 * ══════════════════════════════════════════════════════════════
 */

const Ctx = createContext();
export const useApp = () => useContext(Ctx);

export const FinancialProvider = ({ children }) => {
  const [isDark, setDark] = useState(true);
  const [tab, setTab] = useState("home");
  const [screen, setScreen] = useState("app"); 
  const [state, setState] = useState(() => {
    const saved = localStorage.getItem("finora_pro_v3");
    return saved ? JSON.parse(saved) : {
      user: { name: "Lucas Ferreira", income: 8500, cycleStartDay: 1, investorProfile: "moderate" },
      accounts: [
        { id: 1, name: "Banco Inter", balance: 2350, icon: "🏦", color: "#fb923c" },
        { id: 2, name: "Sicoob PJ", balance: 5200, icon: "🏢", color: "#38bdf8" }
      ],
      receipts: [],
      expenses: [],
      goals: [{ id: 1, name: "Reserva de Emergência", target: 25000, current: 8740, icon: "🛡️" }],
      debts: [], cards: []
    };
  });

  const t = isDark ? THEMES.dark : THEMES.light;
  
  // Responsividade Integrada (Pág. 1)
  const [vp, setVp] = useState({ w: window.innerWidth, mobile: window.innerWidth < 768 });
  useEffect(() => {
    const h = () => setVp({ w: window.innerWidth, mobile: window.innerWidth < 768 });
    window.addEventListener("resize", h);
    return () => window.removeEventListener("resize", h);
  }, []);

  const save = (newState) => {
    setState(newState);
    localStorage.setItem("finora_pro_v3", JSON.stringify(newState));
  };

  const totals = useMemo(() => {
    const inc = state.receipts.reduce((a, b) => a + b.amount, 0);
    const exp = state.expenses.reduce((a, b) => a + b.amount, 0);
    return { inc, exp, bal: inc - exp };
  }, [state]);

  return (
    <Ctx.Provider value={{ state, save, t, isDark, setDark, tab, setTab, totals, vp, screen, setScreen }}>
      {children}
    </Ctx.Provider>
  );
};

/**
 * ══════════════════════════════════════════════════════════════
 * 5. COMPONENTES DE TELA (DASHBOARD, IA, ETC.)
 * ══════════════════════════════════════════════════════════════
 */

const Dashboard = () => {
  const { state, totals, t, vp } = useApp();
  
  return (
    <div style={{ padding: vp.mobile ? "0 16px 120px" : "20px 40px" }}>
      {/* Hero Section (Pág. 18) */}
      <Card style={{ background: t.HERO, color: "#fff", border: "none", marginTop: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <span style={{ fontSize: 12, opacity: 0.7 }}>Saldo Disponível</span>
            <h1 style={{ fontSize: vp.mobile ? 32 : 42, fontWeight: 800, margin: "5px 0" }}>
              {formatters.currency(totals.bal)}
            </h1>
            <div style={{ display: 'flex', gap: 15, marginTop: 10 }}>
              <small>Entradas: <b style={{ color: t.gr }}>{formatters.currency(totals.inc)}</b></small>
              <small>Saídas: <b style={{ color: t.rd }}>{formatters.currency(totals.exp)}</b></small>
            </div>
          </div>
          <div style={{ 
            width: 70, height: 70, borderRadius: '50%', background: 'rgba(255,255,255,0.1)', 
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28 
          }}>✦</div>
        </div>
      </Card>

      {/* Atlas Insight (Pág. 18/46) */}
      <div style={{ 
        marginTop: 20, padding: 16, borderRadius: 20, background: t.ac + '10', 
        border: `1px solid ${t.ac}20`, display: 'flex', gap: 12, alignItems: 'center' 
      }}>
        <div style={{ fontSize: 24 }}>💡</div>
        <div style={{ fontSize: 13, color: t.txt, lineHeight: 1.5 }}>
          <b>Atlas Insight:</b> Com base nos seus gastos de Lazer, você pode economizar <b>R$ 450</b> este mês amortizando sua dívida mais cara.
        </div>
      </div>

      {/* Grid de Contas (Pág. 20) */}
      <h3 style={{ marginTop: 25, fontSize: 16 }}>Minhas Contas</h3>
      <div style={{ display: 'flex', gap: 12, overflowX: 'auto', padding: "10px 0" }}>
        {state.accounts.map(acc => (
          <Card key={acc.id} style={{ minWidth: 160, marginBottom: 0 }}>
            <span style={{ fontSize: 24 }}>{acc.icon}</span>
            <div style={{ fontSize: 12, fontWeight: 700, color: t.sub, marginTop: 10 }}>{acc.name}</div>
            <div style={{ fontSize: 16, fontWeight: 800 }}>{formatters.currency(acc.balance)}</div>
          </Card>
        ))}
      </div>
    </div>
  );
};

/**
 * ══════════════════════════════════════════════════════════════
 * 6. NAVEGAÇÃO E LAYOUT PRINCIPAL
 * ══════════════════════════════════════════════════════════════
 */

export default function App() {
  return (
    <FinancialProvider>
      <Layout />
    </FinancialProvider>
  );
}

function Layout() {
  const { t, tab, setTab, isDark, setDark, vp, state } = useApp();

  return (
    <div style={{ 
      background: t.bg, color: t.txt, minHeight: '100vh', 
      fontFamily: "'Outfit', sans-serif", transition: '0.3s' 
    }}>
      {/* Top Bar (Pág. 58) */}
      <div style={{ 
        padding: "20px 16px", display: "flex", justifyContent: "space-between", 
        alignItems: "center", position: 'sticky', top: 0, background: t.bg + 'ee', 
        backdropFilter: 'blur(10px)', zIndex: 100 
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 38, height: 38, borderRadius: 12, background: t.G1, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>
            {state.user.name[0]}
          </div>
          <b style={{ fontSize: 18 }}>Finora ✦</b>
        </div>
        <button onClick={() => setDark(!isDark)} style={{ background: t.s2, border: 'none', width: 40, height: 40, borderRadius: 12, cursor: 'pointer' }}>
          {isDark ? "☀️" : "🌙"}
        </button>
      </div>

      {/* Conteúdo das Telas */}
      <main>
        {tab === "home" && <Dashboard />}
        {tab === "atlas" && <div style={{ padding: 40, textAlign: 'center' }}><h2>Atlas AI</h2><p>Módulo de Inteligência Artificial</p></div>}
        {/* Outras abas aqui... */}
      </main>

      {/* Bottom Navigation (Pág. 59) */}
      {vp.mobile && (
        <div style={{ 
          position: 'fixed', bottom: 0, left: 0, right: 0, background: t.surf, 
          borderTop: `1px solid ${t.bdr}`, display: 'flex', justifyContent: 'space-around', 
          padding: '12px 0 35px', zIndex: 1000, boxShadow: "0 -5px 20px rgba(0,0,0,0.05)"
        }}>
          {[
            { id: "home", ic: "⊡", label: "Início" },
            { id: "wallet", ic: "▣", label: "Carteira" },
            { id: "atlas", ic: "✦", label: "Atlas AI" },
            { id: "goals", ic: "◈", label: "Metas" },
            { id: "config", ic: "⚙️", label: "Ajustes" }
          ].map(i => (
            <div key={i.id} onClick={() => setTab(i.id)} style={{ 
              textAlign: 'center', color: tab === i.id ? t.ac : t.sub, cursor: 'pointer' 
            }}>
              <div style={{ fontSize: 24 }}>{i.ic}</div>
              <div style={{ fontSize: 9, fontWeight: 800, marginTop: 4, textTransform: 'uppercase' }}>{i.label}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
