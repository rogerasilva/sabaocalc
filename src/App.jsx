import { useState, useEffect } from "react";
import { supabase } from "./supabase";

/* ════════════════════════════════════════════════════════════════
   TEMA
════════════════════════════════════════════════════════════════ */
const C = {
  bg:"#f4f6fb", card:"#ffffff", card2:"#f0f2f8", border:"#e2e6f0", border2:"#c8cfe0",
  accent:"#6d5aff", accentL:"#4f3dd4", accentD:"#3a2ab8",
  green:"#059669", yellow:"#d97706", red:"#dc2626",
  blue:"#0284c7", purple:"#7c3aed", pink:"#db2777", teal:"#0d9488",
  text:"#1a1a2e", sub:"#4b5680", muted:"#8892b0", dim:"#c5cade",
};
const PAL = ["#6d5aff","#059669","#d97706","#dc2626","#0284c7","#db2777","#0d9488","#7c3aed"];

/* ════════════════════════════════════════════════════════════════
   DOMÍNIO: SABOARIA
════════════════════════════════════════════════════════════════ */
const CATS = [
  "🧼 Sabões Artesanais","🧴 Shampoos Sólidos","🕯️ Velas e Aromatizadores",
  "🛁 Escalda-pés e Sais","💆 Cosméticos","🎁 Kits Presenteáveis",
  "🌿 Linha Natural","✨ Linha Premium",
];

const UNITS = [
  {v:"g",     b:"g",  f:1},    {v:"kg",    b:"g",  f:1000},
  {v:"ml",    b:"ml", f:1},    {v:"l",     b:"ml", f:1000},
  {v:"un",    b:"un", f:1},    {v:"gotas", b:"ml", f:0.05},
  {v:"colher",b:"g",  f:5},    {v:"xíc",   b:"ml", f:240},
  {v:"cm",    b:"cm", f:1},    {v:"m",     b:"cm", f:100},
];

const INSUMOS_BIBLIOTECA = [
  {id:"lib1", name:"Óleo de coco",            purchaseUnit:"kg", usedUnit:"g",  purchaseCost:"28"},
  {id:"lib2", name:"Óleo de oliva",           purchaseUnit:"kg", usedUnit:"g",  purchaseCost:"45"},
  {id:"lib3", name:"Óleo de rícino",          purchaseUnit:"kg", usedUnit:"g",  purchaseCost:"38"},
  {id:"lib4", name:"Óleo de palma",           purchaseUnit:"kg", usedUnit:"g",  purchaseCost:"22"},
  {id:"lib5", name:"Manteiga de karité",      purchaseUnit:"kg", usedUnit:"g",  purchaseCost:"85"},
  {id:"lib6", name:"Soda cáustica NaOH",      purchaseUnit:"kg", usedUnit:"g",  purchaseCost:"18"},
  {id:"lib7", name:"Água destilada",          purchaseUnit:"l",  usedUnit:"ml", purchaseCost:"4"},
  {id:"lib8", name:"Fragância lavanda",       purchaseUnit:"kg", usedUnit:"g",  purchaseCost:"120"},
  {id:"lib9", name:"Fragância floral",        purchaseUnit:"kg", usedUnit:"g",  purchaseCost:"95"},
  {id:"lib10",name:"Mica perolada",           purchaseUnit:"kg", usedUnit:"g",  purchaseCost:"180"},
  {id:"lib11",name:"Óxido de ferro",          purchaseUnit:"kg", usedUnit:"g",  purchaseCost:"90"},
  {id:"lib12",name:"Argila branca",           purchaseUnit:"kg", usedUnit:"g",  purchaseCost:"35"},
  {id:"lib13",name:"Sal grosso",              purchaseUnit:"kg", usedUnit:"g",  purchaseCost:"6"},
  {id:"lib14",name:"Sais do Himalaia",        purchaseUnit:"kg", usedUnit:"g",  purchaseCost:"28"},
  {id:"lib15",name:"Cera de abelha",          purchaseUnit:"kg", usedUnit:"g",  purchaseCost:"65"},
  {id:"lib16",name:"Parafina",               purchaseUnit:"kg", usedUnit:"g",  purchaseCost:"22"},
  {id:"lib17",name:"Óleo essencial tea tree", purchaseUnit:"kg", usedUnit:"g",  purchaseCost:"220"},
  {id:"lib18",name:"Vitamina E",             purchaseUnit:"kg", usedUnit:"ml", purchaseCost:"350"},
];

/* ════════════════════════════════════════════════════════════════
   HELPERS DE SUPABASE — converter snake_case ↔ camelCase
════════════════════════════════════════════════════════════════ */
function rowToFormula(row) {
  return {
    id:           row.id,
    name:         row.name,
    category:     row.category     || "",
    margin:       row.margin       ?? 45,
    taxRate:      row.tax_rate     ?? 0,
    laborCost:    String(row.labor_cost  ?? 0),
    otherCosts:   String(row.other_costs ?? 0),
    yieldQty:     String(row.yield_qty   ?? 1),
    cureTime:     row.cure_time    || "",
    batchUnit:    row.batch_unit   || "barras",
    ingredients:  row.ingredients  || [],
    priceHistory: row.price_history|| [],
    createdAt:    row.created_at,
  };
}

function formulaToRow(f, userId) {
  return {
    id:            f.id,
    user_id:       userId,
    name:          f.name,
    category:      f.category,
    margin:        parseFloat(f.margin)     || 45,
    tax_rate:      parseFloat(f.taxRate)    || 0,
    labor_cost:    parseFloat(f.laborCost)  || 0,
    other_costs:   parseFloat(f.otherCosts) || 0,
    yield_qty:     parseFloat(f.yieldQty)   || 1,
    cure_time:     f.cureTime,
    batch_unit:    f.batchUnit,
    ingredients:   f.ingredients,
    price_history: f.priceHistory,
    updated_at:    new Date().toISOString(),
  };
}

function rowToSale(row) {
  return { date: row.date, entries: row.entries || [], note: row.note || "" };
}

/* ════════════════════════════════════════════════════════════════
   CÁLCULOS
════════════════════════════════════════════════════════════════ */
const toBase    = (qty, unit) => { const u = UNITS.find(u => u.v === unit) || UNITS[0]; return (parseFloat(qty) || 0) * u.f; };
const insumoCost= i => { const pQ = toBase(i.purchaseQty, i.purchaseUnit), uQ = toBase(i.usedQty, i.usedUnit), p = parseFloat(i.purchaseCost) || 0; return pQ ? (p / pQ) * uQ : 0; };

function calcFormula(f) {
  const ti = f.ingredients.reduce((s, i) => s + insumoCost(i), 0);
  const lb = parseFloat(f.laborCost) || 0, ot = parseFloat(f.otherCosts) || 0;
  const yl = Math.max(parseFloat(f.yieldQty) || 1, 0.0001);
  const tx = parseFloat(f.taxRate) || 0, mg = Math.min(parseFloat(f.margin) || 0, 99.9);
  const tc = ti + lb + ot, cpu = tc / yl, tpu = cpu * (tx / 100);
  const sp = (cpu + tpu) / (1 - mg / 100);
  const profit = sp - cpu, profitTotal = profit * yl;
  return { ti, lb, ot, yl, tx, mg, tc, cpu, tpu, sp, profit, profitTotal };
}

const fmt   = v => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v || 0);
const fmtN  = v => new Intl.NumberFormat("pt-BR").format(Math.round(v || 0));
const fmtP  = v => `${(v || 0).toFixed(1)}%`;
const fmtD  = iso => new Date(iso + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
const todayISO = () => new Date().toISOString().slice(0, 10);
const uid   = () => Math.random().toString(36).slice(2, 10);

const profColor = mg => mg >= 50 ? C.green : mg >= 30 ? C.yellow : C.red;
const profLabel = mg => mg >= 50 ? "Ótima" : mg >= 30 ? "Boa" : "Atenção";

/* ════════════════════════════════════════════════════════════════
   ATOMS
════════════════════════════════════════════════════════════════ */
function Btn({ children, onClick, color = C.accent, outline = false, full = false, sm = false, disabled = false, style = {} }) {
  const [h, setH] = useState(false);
  return <button onClick={onClick} disabled={disabled}
    onMouseOver={() => setH(true)} onMouseOut={() => setH(false)}
    style={{ background: outline ? "transparent" : `linear-gradient(135deg,${color},${color}bb)`,
      border: `2px solid ${outline ? C.border2 : color}`, borderRadius: sm ? 9 : 12,
      color: outline ? C.sub : "#fff", padding: sm ? "6px 13px" : "11px 22px",
      fontSize: sm ? 12 : 14, fontWeight: 800, cursor: disabled ? "not-allowed" : "pointer",
      fontFamily: "inherit", width: full ? "100%" : "auto", opacity: disabled ? .6 : 1,
      boxShadow: h && !disabled && !outline ? `0 6px 20px ${color}44` : "none",
      transform: h && !disabled ? "translateY(-1px)" : "none", transition: "all .18s", ...style }}>
    {children}
  </button>;
}

function Inp({ label, type = "text", placeholder, value, onChange, error, style = {} }) {
  const [f, setF] = useState(false);
  return <div style={{ marginBottom: 14 }}>
    {label && <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: C.sub, textTransform: "uppercase", letterSpacing: ".8px", marginBottom: 5 }}>{label}</label>}
    <input type={type} placeholder={placeholder} value={value} onChange={onChange}
      onFocus={() => setF(true)} onBlur={() => setF(false)}
      style={{ width: "100%", boxSizing: "border-box", padding: "11px 14px", borderRadius: 11, fontSize: 14,
        background: C.card2, border: `2px solid ${error ? C.red : f ? C.accent : C.border}`,
        color: C.text, outline: "none", fontFamily: "inherit",
        boxShadow: f ? `0 0 0 4px ${C.accent}22` : "none", transition: "all .18s", ...style }} />
    {error && <p style={{ margin: "4px 0 0", fontSize: 11, color: C.red }}>{error}</p>}
  </div>;
}

function Sel({ label, value, onChange, options }) {
  return <div style={{ marginBottom: 14 }}>
    {label && <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: C.sub, textTransform: "uppercase", letterSpacing: ".8px", marginBottom: 5 }}>{label}</label>}
    <select value={value} onChange={onChange}
      style={{ width: "100%", padding: "11px 14px", borderRadius: 11, fontSize: 14,
        background: C.card2, border: `2px solid ${C.border}`, color: C.text, outline: "none", fontFamily: "inherit" }}>
      {options.map(o => <option key={o.v || o} value={o.v || o}>{o.l || o}</option>)}
    </select>
  </div>;
}

function Tag({ children, color = C.accent }) {
  return <span style={{ background: `${color}22`, color, border: `1px solid ${color}44`, borderRadius: 20, padding: "2px 9px", fontSize: 11, fontWeight: 700 }}>{children}</span>;
}

function Toast({ msg, type = "success", onDone }) {
  useEffect(() => { const t = setTimeout(onDone, 2400); return () => clearTimeout(t); }, []);
  const col = type === "error" ? C.red : C.green;
  return <div style={{ position: "fixed", bottom: 90, left: "50%", transform: "translateX(-50%)",
    background: C.card, border: `2px solid ${col}44`, borderRadius: 14, padding: "11px 20px",
    fontSize: 13, fontWeight: 700, color: C.text, zIndex: 9999,
    boxShadow: "0 8px 28px rgba(0,0,0,.15)", display: "flex", alignItems: "center", gap: 8, whiteSpace: "nowrap" }}>
    <span style={{ color: col }}>{type === "error" ? "✕" : "✓"}</span>{msg}
  </div>;
}

function Spinner() {
  return <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: 40 }}>
    <div style={{ width: 32, height: 32, borderRadius: "50%", border: `3px solid ${C.border}`, borderTopColor: C.accent, animation: "spin .7s linear infinite" }} />
    <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
  </div>;
}

/* ════════════════════════════════════════════════════════════════
   BOTTOM NAV
════════════════════════════════════════════════════════════════ */
function BottomNav({ tab, setTab }) {
  const tabs = [
    { id: "home",     icon: "🏠", label: "Início" },
    { id: "formulas", icon: "📋", label: "Fórmulas" },
    { id: "sales",    icon: "🛒", label: "Vendas" },
    { id: "report",   icon: "📊", label: "Relatório" },
  ];
  return <nav style={{ position: "fixed", bottom: 0, left: 0, right: 0, maxWidth: 600, margin: "0 auto",
    background: C.card, borderTop: `2px solid ${C.border}`, display: "flex", zIndex: 100,
    boxShadow: "0 -4px 24px rgba(0,0,0,.08)" }}>
    {tabs.map(t => {
      const active = tab === t.id;
      return <button key={t.id} onClick={() => setTab(t.id)}
        style={{ flex: 1, background: "none", border: "none", padding: "9px 0 11px", cursor: "pointer",
          display: "flex", flexDirection: "column", alignItems: "center", gap: 2, fontFamily: "inherit",
          borderTop: `2px solid ${active ? C.accent : "transparent"}`, transition: "all .15s" }}>
        <span style={{ fontSize: 17 }}>{t.icon}</span>
        <span style={{ fontSize: 9, fontWeight: active ? 800 : 500, color: active ? C.accentL : C.muted }}>{t.label}</span>
      </button>;
    })}
  </nav>;
}

/* ════════════════════════════════════════════════════════════════
   HOME
════════════════════════════════════════════════════════════════ */
function HomeTab({ formulas, sales, goal, setTab, onNewFormula, onLaunchToday }) {
  const calcDay = d => {
    let rev = 0, prof = 0, units = 0;
    (d.entries || []).forEach(e => {
      const f = formulas.find(f => f.id === e.formulaId); if (!f) return;
      const c = calcFormula(f); rev += c.sp * e.qty; prof += c.profit * e.qty; units += e.qty;
    });
    return { rev, prof, units };
  };

  const todaySales  = sales.find(d => d.date === todayISO()) || { date: todayISO(), entries: [], note: "" };
  const td          = calcDay(todaySales);
  const thisMonth   = new Date().toISOString().slice(0, 7);
  const monthTotals = sales.filter(d => d.date.startsWith(thisMonth))
    .reduce((a, d) => { const c = calcDay(d); return { rev: a.rev + c.rev, prof: a.prof + c.prof }; }, { rev: 0, prof: 0 });
  const goalPct     = goal > 0 ? Math.min(monthTotals.rev / goal, 1) : 0;
  const best        = [...formulas].sort((a, b) => calcFormula(b).profit - calcFormula(a).profit)[0];

  return <div style={{ paddingBottom: 80 }}>
    {/* Hero */}
    <div style={{ background: `linear-gradient(135deg,#4f3dd4,${C.accent})`, padding: "24px 20px 32px", position: "relative", overflow: "hidden" }}>
      <div style={{ position: "absolute", top: -30, right: -30, width: 120, height: 120, borderRadius: "50%", background: "rgba(109,90,255,.15)" }} />
      <div style={{ position: "absolute", bottom: -20, left: -20, width: 80, height: 80, borderRadius: "50%", background: "rgba(109,90,255,.1)" }} />
      <div style={{ fontSize: 11, color: "rgba(255,255,255,.75)", fontWeight: 700, textTransform: "uppercase", letterSpacing: "1px", marginBottom: 4 }}>SabãoCalc</div>
      <div style={{ fontSize: 22, fontWeight: 900, color: "#fff", marginBottom: 2 }}>Olá, artesã! 🧼</div>
      <div style={{ fontSize: 13, color: "rgba(255,255,255,.85)" }}>{new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" })}</div>
    </div>

    <div style={{ padding: "0 16px", marginTop: -16 }}>
      {/* Hoje */}
      <div style={{ background: C.card, border: `2px solid ${td.units > 0 ? C.accent + "44" : C.border}`, borderRadius: 18, padding: "16px", marginBottom: 12, boxShadow: "0 4px 20px rgba(0,0,0,.06)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <div style={{ fontSize: 14, fontWeight: 800 }}>📅 Vendas de hoje</div>
          <Btn sm onClick={onLaunchToday} color={C.accent}>{td.units > 0 ? "✏️ Editar" : "+ Lançar"}</Btn>
        </div>
        {td.units === 0
          ? <div style={{ textAlign: "center", padding: "12px 0", color: C.muted, fontSize: 13 }}>Nenhuma venda lançada ainda hoje</div>
          : <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8 }}>
            {[["Faturamento", fmt(td.rev), C.accent], ["Lucro", fmt(td.prof), C.green], ["Unidades", fmtN(td.units) + " un", C.yellow]].map(([l, v, col]) =>
              <div key={l} style={{ textAlign: "center", background: C.card2, borderRadius: 10, padding: "10px 6px", border: `1.5px solid ${col}33` }}>
                <div style={{ fontSize: 9, color: C.muted, textTransform: "uppercase", fontWeight: 700, letterSpacing: ".6px", marginBottom: 3 }}>{l}</div>
                <div style={{ fontSize: 14, fontWeight: 900, color: col }}>{v}</div>
              </div>
            )}
          </div>}
      </div>

      {/* Meta */}
      <div style={{ background: C.card, border: `1.5px solid ${C.border}`, borderRadius: 14, padding: "14px 16px", marginBottom: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
          <div style={{ fontSize: 13, fontWeight: 800 }}>🎯 Meta do mês</div>
          <div style={{ fontSize: 13, fontWeight: 900, color: goalPct >= 1 ? C.green : C.accentL }}>{(goalPct * 100).toFixed(0)}%{goalPct >= 1 ? " ✓" : ""}</div>
        </div>
        <div style={{ height: 8, borderRadius: 10, background: C.border, overflow: "hidden", marginBottom: 5 }}>
          <div style={{ height: "100%", width: `${goalPct * 100}%`,
            background: goalPct >= 1 ? `linear-gradient(90deg,${C.green},#34d399)` : `linear-gradient(90deg,${C.accent},${C.accentL})`,
            borderRadius: 10, transition: "width .6s cubic-bezier(.34,1.56,.64,1)" }} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: C.muted }}>
          <span>{fmt(monthTotals.rev)}</span><span>Meta: {fmt(goal)}</span>
        </div>
      </div>

      {/* Atalhos */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 12 }}>
        {[
          { icon: "📊", title: "Relatório",    sub: "Ver rentabilidade",              tab: "report",   col: C.green },
          { icon: "➕", title: "Nova fórmula", sub: `${formulas.length} cadastradas`, action: onNewFormula, col: C.accent },
          { icon: "🛒", title: "Lançar vendas",sub: "Resumo diário",                  action: onLaunchToday, col: C.yellow },
          { icon: "📋", title: "Fórmulas",     sub: "Ver todas",                      tab: "formulas", col: C.purple },
        ].map(item => <button key={item.title} onClick={item.tab ? () => setTab(item.tab) : item.action}
          style={{ background: C.card, border: `1.5px solid ${C.border}`, borderRadius: 14, padding: "14px", cursor: "pointer", fontFamily: "inherit", textAlign: "left", transition: "border-color .15s" }}
          onMouseOver={e => e.currentTarget.style.borderColor = item.col + "88"}
          onMouseOut={e => e.currentTarget.style.borderColor = C.border}>
          <div style={{ fontSize: 22, marginBottom: 6 }}>{item.icon}</div>
          <div style={{ fontSize: 13, fontWeight: 800, color: C.text }}>{item.title}</div>
          <div style={{ fontSize: 11, color: C.muted }}>{item.sub}</div>
        </button>)}
      </div>

      {/* Mais lucrativa */}
      {best && <div style={{ background: C.card, border: `1.5px solid ${C.yellow}33`, borderRadius: 14, padding: "14px 16px" }}>
        <div style={{ fontSize: 11, color: C.yellow, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".7px", marginBottom: 6 }}>🏆 Fórmula mais lucrativa</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 800, color: C.text }}>{best.name}</div>
            <div style={{ fontSize: 11, color: C.muted }}>{best.category}{best.cureTime ? " · ⏳ " + best.cureTime : ""}</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 16, fontWeight: 900, color: C.green }}>{fmt(calcFormula(best).profit)}<span style={{ fontSize: 10, color: C.muted }}>/{best.batchUnit || "un"}</span></div>
            <div style={{ fontSize: 11, color: C.accentL }}>{fmtP(best.margin)} margem</div>
          </div>
        </div>
      </div>}
    </div>
  </div>;
}

/* ════════════════════════════════════════════════════════════════
   FORMULA FORM
════════════════════════════════════════════════════════════════ */
function FormulaForm({ initial, onSave, onCancel }) {
  const blank = { id: uid(), name: "", category: CATS[0], margin: 45, taxRate: 0, laborCost: "", otherCosts: "", yieldQty: "", cureTime: "", batchUnit: "barras", ingredients: [], priceHistory: [], createdAt: new Date().toISOString() };
  const [f, setF]       = useState(initial || blank);
  const [step, setStep] = useState(0);
  const [libOpen, setLibOpen] = useState(false);
  const [saving, setSaving]   = useState(false);

  const calc  = calcFormula(f);
  const valid = f.name.trim() && f.ingredients.length > 0 && parseFloat(f.yieldQty) > 0;

  const updF   = (k, v) => setF(p => ({ ...p, [k]: v }));
  function addIng(base = null) {
    const ing = base ? { ...base, id: uid(), purchaseQty: "1", usedQty: "" }
                     : { id: uid(), name: "", purchaseQty: "1", purchaseUnit: "kg", purchaseCost: "", usedQty: "", usedUnit: "g" };
    setF(p => ({ ...p, ingredients: [...p.ingredients, ing] }));
    setLibOpen(false);
  }
  const updIng = (id, k, v) => setF(p => ({ ...p, ingredients: p.ingredients.map(i => i.id === id ? { ...i, [k]: v } : i) }));
  const delIng = id => setF(p => ({ ...p, ingredients: p.ingredients.filter(i => i.id !== id) }));

  async function handleSave() {
    setSaving(true);
    const history = [...(f.priceHistory || [])];
    const last    = history[history.length - 1];
    if (!last || last.price !== calc.sp || last.margin !== f.margin)
      history.push({ price: parseFloat(calc.sp.toFixed(2)), margin: parseFloat(f.margin), date: todayISO() });
    await onSave({ ...f, priceHistory: history, updatedAt: new Date().toISOString() });
    setSaving(false);
  }

  const STEPS = ["Produto", "Insumos", "Custos", "Margem & Preço"];

  return <div style={{ height: "100vh", background: C.bg, display: "flex", flexDirection: "column", overflow: "hidden" }}>
    {/* Header */}
    <div style={{ background: C.card, borderBottom: `1.5px solid ${C.border}`, padding: "14px 18px", flexShrink: 0 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
        <button onClick={onCancel} style={{ background: "none", border: "none", color: C.sub, cursor: "pointer", fontSize: 13, fontFamily: "inherit" }}>← Voltar</button>
        <div style={{ fontSize: 15, fontWeight: 900, color: C.text }}>{initial ? "Editar Fórmula" : "Nova Fórmula"}</div>
        <div style={{ width: 60 }} />
      </div>
      <div style={{ display: "flex" }}>
        {STEPS.map((s, i) => <div key={s} style={{ flex: 1, textAlign: "center" }}>
          <div style={{ height: 3, borderRadius: 10, background: i <= step ? C.accent : C.border, transition: "background .3s", marginBottom: 3 }} />
          <div style={{ fontSize: 9, color: i === step ? C.accentL : C.muted, fontWeight: i === step ? 800 : 400 }}>{s}</div>
        </div>)}
      </div>
    </div>

    <div style={{ flex: 1, overflowY: "auto", padding: "18px 18px 100px" }}>
      {/* STEP 0 — produto */}
      {step === 0 && <div>
        <Inp label="Nome da fórmula" placeholder="Ex: Sabão de Coco com Lavanda" value={f.name} onChange={e => updF("name", e.target.value)} />
        <Sel label="Categoria" value={f.category} onChange={e => updF("category", e.target.value)} options={CATS.map(c => ({ v: c, l: c }))} />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <Inp label="Tempo de cura" placeholder="Ex: 30 dias" value={f.cureTime} onChange={e => updF("cureTime", e.target.value)} />
          <Inp label="Unidade do lote" placeholder="barras, potes..." value={f.batchUnit} onChange={e => updF("batchUnit", e.target.value)} />
        </div>
      </div>}

      {/* STEP 1 — insumos */}
      {step === 1 && <div>
        <button onClick={() => setLibOpen(p => !p)}
          style={{ width: "100%", background: `${C.accent}15`, border: `1.5px solid ${C.accent}44`, borderRadius: 12, padding: "11px 14px", cursor: "pointer", fontFamily: "inherit", color: C.accentL, fontSize: 13, fontWeight: 700, marginBottom: 14, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span>📚 Adicionar da biblioteca de insumos</span>
          <span>{libOpen ? "▲" : "▼"}</span>
        </button>
        {libOpen && <div style={{ background: C.card2, border: `1.5px solid ${C.border}`, borderRadius: 12, padding: "12px", marginBottom: 14 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {INSUMOS_BIBLIOTECA.map(lib => <button key={lib.id} onClick={() => addIng(lib)}
              style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 20, padding: "5px 12px", fontSize: 11, color: C.accentL, cursor: "pointer", fontFamily: "inherit" }}>+ {lib.name}</button>)}
          </div>
        </div>}

        {f.ingredients.map((ing, idx) => <div key={ing.id} style={{ background: C.card, border: `1.5px solid ${PAL[idx % PAL.length]}33`, borderRadius: 14, padding: "14px", marginBottom: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: PAL[idx % PAL.length] }} />
              <span style={{ fontSize: 13, fontWeight: 700, color: C.text }}>{ing.name || "Insumo " + (idx + 1)}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {insumoCost(ing) > 0 && <Tag color={PAL[idx % PAL.length]}>{fmt(insumoCost(ing))}</Tag>}
              <button onClick={() => delIng(ing.id)} style={{ background: C.red + "22", border: "none", borderRadius: 8, color: C.red, cursor: "pointer", padding: "3px 8px", fontSize: 11, fontFamily: "inherit" }}>✕</button>
            </div>
          </div>
          <Inp placeholder="Nome do insumo" value={ing.name} onChange={e => updIng(ing.id, "name", e.target.value)} style={{ marginBottom: 8 }} />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
            <Inp label="Qtd comprada" type="number" placeholder="1" value={ing.purchaseQty} onChange={e => updIng(ing.id, "purchaseQty", e.target.value)} style={{ marginBottom: 0 }} />
            <Sel label="Unidade" value={ing.purchaseUnit} onChange={e => updIng(ing.id, "purchaseUnit", e.target.value)} options={UNITS.map(u => ({ v: u.v, l: u.v }))} />
            <Inp label="Custo (R$)" type="number" placeholder="0,00" value={ing.purchaseCost} onChange={e => updIng(ing.id, "purchaseCost", e.target.value)} style={{ marginBottom: 0 }} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 8 }}>
            <Inp label="Qtd usada" type="number" placeholder="0" value={ing.usedQty} onChange={e => updIng(ing.id, "usedQty", e.target.value)} style={{ marginBottom: 0 }} />
            <Sel label="Unidade" value={ing.usedUnit} onChange={e => updIng(ing.id, "usedUnit", e.target.value)} options={UNITS.map(u => ({ v: u.v, l: u.v }))} />
          </div>
        </div>)}

        <button onClick={() => addIng()} style={{ width: "100%", background: "transparent", border: `2px dashed ${C.border2}`, borderRadius: 14, padding: "14px", color: C.accentL, cursor: "pointer", fontSize: 14, fontWeight: 700, fontFamily: "inherit" }}>+ Adicionar insumo manualmente</button>
      </div>}

      {/* STEP 2 — custos */}
      {step === 2 && <div>
        <Inp label="Rendimento do lote (qtd)" type="number" placeholder="Ex: 10" value={f.yieldQty} onChange={e => updF("yieldQty", e.target.value)} />
        <Inp label="Mão de obra (R$)" type="number" placeholder="0,00" value={f.laborCost} onChange={e => updF("laborCost", e.target.value)} />
        <Inp label="Embalagem e outros (R$)" type="number" placeholder="0,00" value={f.otherCosts} onChange={e => updF("otherCosts", e.target.value)} />
        <div style={{ background: C.card2, border: `1.5px solid ${C.border}`, borderRadius: 14, padding: "16px", marginTop: 4 }}>
          <div style={{ fontSize: 12, fontWeight: 800, color: C.sub, textTransform: "uppercase", letterSpacing: ".7px", marginBottom: 10 }}>Resumo de custos</div>
          {[["Insumos", fmt(calc.ti), C.accent], ["Mão de obra", fmt(calc.lb), C.blue], ["Embalagem/outros", fmt(calc.ot), C.yellow]].map(([l, v, c]) =>
            <div key={l} style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, fontSize: 13 }}>
              <span style={{ color: C.muted }}>{l}</span><span style={{ fontWeight: 700, color: c }}>{v}</span>
            </div>
          )}
          <div style={{ height: 1, background: C.border, margin: "10px 0" }} />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}>
            <span style={{ fontWeight: 700, color: C.text }}>Custo por {f.batchUnit || "un"}</span>
            <span style={{ fontWeight: 900, color: C.text }}>{fmt(calc.cpu)}</span>
          </div>
        </div>
      </div>}

      {/* STEP 3 — margem + resultado */}
      {step === 3 && <div>
        {/* Resumo readonly */}
        <div style={{ background: C.card2, border: `1.5px solid ${C.border}`, borderRadius: 14, padding: "16px", marginBottom: 18 }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: C.sub, textTransform: "uppercase", letterSpacing: ".8px", marginBottom: 10 }}>📋 Custo de produção</div>
          {[["Insumos", fmt(calc.ti), C.accent], ["Mão de obra", fmt(calc.lb), C.blue], ["Embalagem/outros", fmt(calc.ot), C.yellow]].map(([l, v, c]) =>
            <div key={l} style={{ display: "flex", justifyContent: "space-between", marginBottom: 7, fontSize: 13 }}>
              <span style={{ color: C.sub }}>{l}</span><span style={{ fontWeight: 700, color: c }}>{v}</span>
            </div>
          )}
          <div style={{ height: 1, background: C.border, margin: "10px 0" }} />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}>
            <span style={{ fontWeight: 700, color: C.text }}>Custo por {f.batchUnit || "un"}</span>
            <span style={{ fontWeight: 900, color: C.accent }}>{fmt(calc.cpu)}</span>
          </div>
        </div>

        {/* Margem */}
        <div style={{ background: C.card, border: `2px solid ${C.accent}44`, borderRadius: 16, padding: "18px", marginBottom: 18 }}>
          <div style={{ fontSize: 13, fontWeight: 800, color: C.text, marginBottom: 4 }}>💰 Qual margem de lucro você quer aplicar?</div>
          <div style={{ fontSize: 12, color: C.muted, marginBottom: 14, lineHeight: 1.5 }}>
            Com base no custo de <strong style={{ color: C.accent }}>{fmt(calc.cpu)}</strong> por {f.batchUnit || "unidade"}, defina sua margem:
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 12 }}>
            <input type="range" min="5" max="200" value={f.margin} onChange={e => updF("margin", parseFloat(e.target.value))}
              style={{ flex: 1, accentColor: C.accent, height: 6 }} />
            <div style={{ fontSize: 26, fontWeight: 900, color: profColor(f.margin), minWidth: 60, textAlign: "right" }}>{f.margin}%</div>
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
            {[[25, "Básica"], [45, "Artesanal"], [65, "Premium"], [100, "Luxo"]].map(([v, l]) =>
              <button key={l} onClick={() => updF("margin", v)}
                style={{ background: f.margin === v ? C.accent : C.card2, border: `1.5px solid ${f.margin === v ? C.accent : C.border}`, borderRadius: 20, padding: "5px 13px", fontSize: 11, fontWeight: 700, color: f.margin === v ? "#fff" : C.muted, cursor: "pointer", fontFamily: "inherit", transition: "all .15s" }}>{l} · {v}%</button>
            )}
          </div>
          <Inp label="Imposto / taxa (%)" type="number" placeholder="0" value={f.taxRate} onChange={e => updF("taxRate", e.target.value)} style={{ marginBottom: 0 }} />
        </div>

        {/* Resultado */}
        <div style={{ background: `linear-gradient(135deg,${C.accentD},${C.accent})`, borderRadius: 18, padding: "22px", marginBottom: 14, textAlign: "center" }}>
          <div style={{ fontSize: 12, color: "rgba(255,255,255,.8)", marginBottom: 4 }}>💰 Preço sugerido por {f.batchUnit || "unidade"}</div>
          <div style={{ fontSize: 50, fontWeight: 900, color: "#fff", letterSpacing: -2 }}>{fmt(calc.sp)}</div>
          <div style={{ display: "flex", gap: 8, justifyContent: "center", marginTop: 10, flexWrap: "wrap" }}>
            {[["Lucro " + fmt(calc.profit) + "/" + (f.batchUnit || "un")], ["Margem " + fmtP(f.margin)], ["Lote " + calc.yl + " " + (f.batchUnit || "un")]].map(([l]) =>
              <span key={l} style={{ background: "rgba(255,255,255,.2)", color: "#fff", borderRadius: 20, padding: "4px 12px", fontSize: 12, fontWeight: 700 }}>{l}</span>
            )}
          </div>
          {f.cureTime && <div style={{ marginTop: 10, fontSize: 12, color: "rgba(255,255,255,.75)" }}>⏳ Cura: {f.cureTime}</div>}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          {[["Custo total lote", fmt(calc.tc), C.accent], ["Lucro total lote", fmt(calc.profitTotal), C.green], ["Custo por un", fmt(calc.cpu), C.blue], ["Preço de venda", fmt(calc.sp), C.yellow]].map(([l, v, c]) =>
            <div key={l} style={{ background: C.card2, border: `1.5px solid ${c}33`, borderRadius: 12, padding: "12px", textAlign: "center" }}>
              <div style={{ fontSize: 9, color: C.muted, textTransform: "uppercase", letterSpacing: ".6px", marginBottom: 3 }}>{l}</div>
              <div style={{ fontSize: 14, fontWeight: 900, color: c }}>{v}</div>
            </div>
          )}
        </div>
      </div>}
    </div>

    {/* Footer */}
    <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, maxWidth: 600, margin: "0 auto", background: C.card, borderTop: `1.5px solid ${C.border}`, padding: "12px 18px", display: "flex", gap: 10 }}>
      {step > 0 && <Btn outline onClick={() => setStep(s => s - 1)}>← Voltar</Btn>}
      {step < 3 && <Btn full onClick={() => setStep(s => s + 1)} color={C.accent}>Próximo →</Btn>}
      {step === 3 && <Btn full onClick={handleSave} color={C.green} disabled={!valid || saving}>{saving ? "Salvando..." : "💾 Salvar fórmula"}</Btn>}
    </div>
  </div>;
}

/* ════════════════════════════════════════════════════════════════
   FORMULAS TAB
════════════════════════════════════════════════════════════════ */
function FormulasTab({ formulas, onNew, onEdit, onDelete, onDuplicate }) {
  const [search, setSearch]       = useState("");
  const [catFilter, setCatFilter] = useState("Todos");
  const [menu, setMenu]           = useState(null);
  const [copied, setCopied]       = useState(false);

  function shareFormula(f) {
    const data = btoa(unescape(encodeURIComponent(JSON.stringify(f))));
    const url  = `${window.location.origin}${window.location.pathname}?formula=${data}`;
    if (navigator.share) {
      navigator.share({ title: f.name, text: `Confira minha fórmula: ${f.name}`, url });
    } else {
      navigator.clipboard.writeText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2500); });
    }
    setMenu(null);
  }

  const cats     = ["Todos", ...new Set(formulas.map(f => f.category))];
  const filtered = formulas.filter(f =>
    (catFilter === "Todos" || f.category === catFilter) &&
    f.name.toLowerCase().includes(search.toLowerCase())
  );

  return <div style={{ paddingBottom: 80 }}>
    <div style={{ background: C.card, borderBottom: `1.5px solid ${C.border}`, padding: "14px 18px", position: "sticky", top: 0, zIndex: 50 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
        <div style={{ fontSize: 18, fontWeight: 900 }}>📋 Fórmulas</div>
        <Btn sm onClick={onNew} color={C.accent}>+ Nova</Btn>
      </div>
      <input placeholder="🔍 Buscar fórmula..." value={search} onChange={e => setSearch(e.target.value)}
        style={{ width: "100%", boxSizing: "border-box", padding: "9px 14px", borderRadius: 10, fontSize: 13, background: C.card2, border: `1.5px solid ${C.border}`, color: C.text, outline: "none", fontFamily: "inherit" }} />
      <div style={{ display: "flex", gap: 6, marginTop: 10, overflowX: "auto", paddingBottom: 2 }}>
        {cats.map(c => <button key={c} onClick={() => setCatFilter(c)}
          style={{ flexShrink: 0, padding: "5px 12px", borderRadius: 20, border: `1.5px solid ${catFilter === c ? C.accent : C.border}`, background: catFilter === c ? `${C.accent}22` : "transparent", color: catFilter === c ? C.accentL : C.muted, cursor: "pointer", fontSize: 11, fontWeight: 700, fontFamily: "inherit" }}>{c}</button>)}
      </div>
    </div>

    <div style={{ padding: "12px 16px" }}>
      {filtered.length === 0 && <div style={{ textAlign: "center", padding: "40px 0", color: C.muted }}>
        <div style={{ fontSize: 36, marginBottom: 8 }}>🧼</div>
        <div style={{ fontSize: 14 }}>Nenhuma fórmula encontrada</div>
        <button onClick={onNew} style={{ background: "none", border: "none", color: C.accentL, cursor: "pointer", fontFamily: "inherit", fontSize: 14, marginTop: 8, textDecoration: "underline" }}>Criar nova →</button>
      </div>}

      {filtered.map((f, i) => {
        const c = calcFormula(f);
        return <div key={f.id} style={{ background: C.card, border: `1.5px solid ${PAL[i % PAL.length]}33`, borderRadius: 16, padding: "14px 16px", marginBottom: 10, position: "relative" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3 }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: PAL[i % PAL.length], flexShrink: 0 }} />
                <div style={{ fontSize: 15, fontWeight: 800, color: C.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.name}</div>
              </div>
              <div style={{ fontSize: 11, color: C.muted, paddingLeft: 16 }}>{f.category}{f.cureTime && f.cureTime !== "—" ? " · ⏳ " + f.cureTime : ""}</div>
            </div>
            <button onClick={e => { e.stopPropagation(); setMenu(menu === f.id ? null : f.id); }}
              style={{ background: C.card2, border: `1px solid ${C.border}`, borderRadius: 8, color: C.sub, cursor: "pointer", padding: "4px 9px", fontSize: 13, fontFamily: "inherit", flexShrink: 0 }}>⋯</button>
          </div>

          {menu === f.id && <div style={{ position: "absolute", top: 44, right: 16, background: C.card, border: `2px solid ${C.border}`, borderRadius: 12, zIndex: 200, overflow: "hidden", boxShadow: "0 8px 24px rgba(0,0,0,.12)" }}>
            {[
              ["✏️ Editar",       () => { onEdit(f); setMenu(null); },      C.text],
              ["📋 Duplicar",     () => { onDuplicate(f); setMenu(null); },  C.blue],
              ["🔗 Compartilhar", () => shareFormula(f),                     C.accent],
              ["🗑️ Excluir",      () => { onDelete(f.id); setMenu(null); }, C.red],
            ].map(([l, fn, col]) =>
              <button key={l} onClick={fn} style={{ display: "block", width: "100%", background: "none", border: "none", borderBottom: `1px solid ${C.border}`, padding: "11px 20px", color: col, cursor: "pointer", fontSize: 13, fontWeight: 600, fontFamily: "inherit", textAlign: "left" }}>{l}</button>
            )}
          </div>}

          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8 }}>
            {[["Preço/" + (f.batchUnit || "un"), fmt(c.sp), C.text], ["Lucro/" + (f.batchUnit || "un"), fmt(c.profit), C.green], ["Margem", fmtP(c.mg), profColor(c.mg)]].map(([l, v, col]) =>
              <div key={l} style={{ background: C.card2, borderRadius: 10, padding: "8px", textAlign: "center", border: `1.5px solid ${col}33` }}>
                <div style={{ fontSize: 9, color: C.muted, textTransform: "uppercase", fontWeight: 700, letterSpacing: ".5px", marginBottom: 2 }}>{l}</div>
                <div style={{ fontSize: 13, fontWeight: 900, color: col }}>{v}</div>
              </div>
            )}
          </div>
        </div>;
      })}
    </div>
    {menu && <div style={{ position: "fixed", inset: 0, zIndex: 100 }} onClick={() => setMenu(null)} />}
    {copied && <Toast msg="🔗 Link copiado!" type="success" onDone={() => setCopied(false)} />}
  </div>;
}

/* ════════════════════════════════════════════════════════════════
   SALES TAB
════════════════════════════════════════════════════════════════ */
function SalesTab({ formulas, sales, setSales, goal, setGoal, userId }) {
  const [view, setView]         = useState("dash");
  const [form, setForm]         = useState(null);
  const [goalModal, setGoalModal] = useState(false);

  const calcDay = d => {
    let rev = 0, prof = 0, units = 0;
    (d.entries || []).forEach(e => {
      const f = formulas.find(f => f.id === e.formulaId); if (!f) return;
      const c = calcFormula(f); rev += c.sp * e.qty; prof += c.profit * e.qty; units += e.qty;
    });
    return { rev, prof, units };
  };

  const thisMonth   = new Date().toISOString().slice(0, 7);
  const monthSales  = sales.filter(d => d.date.startsWith(thisMonth));
  const monthTotals = monthSales.reduce((a, d) => { const c = calcDay(d); return { rev: a.rev + c.rev, prof: a.prof + c.prof, units: a.units + c.units }; }, { rev: 0, prof: 0, units: 0 });
  const goalPct     = goal > 0 ? Math.min(monthTotals.rev / goal, 1) : 0;
  const todaySales  = sales.find(d => d.date === todayISO()) || { date: todayISO(), entries: [], note: "" };
  const td          = calcDay(todaySales);

  const productRank = formulas.map(f => {
    let qty = 0, rev = 0, prof = 0;
    monthSales.forEach(d => { const e = d.entries.find(e => e.formulaId === f.id); if (!e) return; const c = calcFormula(f); qty += e.qty; rev += c.sp * e.qty; prof += c.profit * e.qty; });
    return { ...f, qty, rev, prof };
  }).filter(f => f.qty > 0).sort((a, b) => b.rev - a.rev);

  async function saveDay(date, entries, note) {
    const existing = sales.find(d => d.date === date);
    const { error } = await supabase.from("sales").upsert({
      ...(existing ? {} : {}),
      user_id: userId, date, entries, note,
    }, { onConflict: "user_id,date" });
    if (!error) {
      setSales(prev => {
        if (prev.find(d => d.date === date)) return prev.map(d => d.date === date ? { ...d, entries, note } : d);
        return [...prev, { date, entries, note }].sort((a, b) => a.date.localeCompare(b.date));
      });
    }
    setForm(null);
  }

  async function saveGoal(val) {
    await supabase.from("settings").upsert({ user_id: userId, goal: val, updated_at: new Date().toISOString() });
    setGoal(val);
    setGoalModal(false);
  }

  return <div style={{ paddingBottom: 80 }}>
    <div style={{ background: C.card, borderBottom: `1.5px solid ${C.border}`, padding: "14px 18px", position: "sticky", top: 0, zIndex: 50 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <div style={{ fontSize: 18, fontWeight: 900 }}>🛒 Vendas</div>
        <Btn sm onClick={() => setForm(todaySales)} color={C.accent}>+ Lançar hoje</Btn>
      </div>
      <div style={{ display: "flex", background: C.card2, borderRadius: 10, padding: 3, border: `1.5px solid ${C.border}` }}>
        {[["dash", "📊 Painel"], ["history", "📋 Histórico"]].map(([id, label]) =>
          <button key={id} onClick={() => setView(id)}
            style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: "none", fontFamily: "inherit", background: view === id ? C.accent : "transparent", color: view === id ? "#fff" : C.muted, cursor: "pointer", fontSize: 12, fontWeight: 700, transition: "all .15s" }}>{label}</button>
        )}
      </div>
    </div>

    <div style={{ padding: "14px 16px" }}>
      {view === "dash" && <>
        <div style={{ background: C.card, border: `2px solid ${td.units > 0 ? C.accent + "44" : C.border}`, borderRadius: 16, padding: "16px", marginBottom: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
            <div style={{ fontSize: 14, fontWeight: 800 }}>📅 Hoje</div>
            <button onClick={() => setForm(todaySales)} style={{ background: C.card2, border: `1px solid ${C.border}`, borderRadius: 8, color: C.sub, cursor: "pointer", padding: "4px 10px", fontSize: 11, fontFamily: "inherit" }}>{td.units > 0 ? "✏️ Editar" : "+ Lançar"}</button>
          </div>
          {td.units === 0
            ? <div style={{ textAlign: "center", color: C.muted, fontSize: 13, padding: "8px 0" }}>Nenhuma venda lançada</div>
            : <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8 }}>
              {[["Fat.", fmt(td.rev), C.accentL], ["Lucro", fmt(td.prof), C.green], ["Un.", fmtN(td.units), C.yellow]].map(([l, v, col]) =>
                <div key={l} style={{ background: C.card2, borderRadius: 10, padding: "10px 6px", textAlign: "center", border: `1.5px solid ${col}33` }}>
                  <div style={{ fontSize: 9, color: C.muted, textTransform: "uppercase", fontWeight: 700, letterSpacing: ".6px", marginBottom: 2 }}>{l}</div>
                  <div style={{ fontSize: 14, fontWeight: 900, color: col }}>{v}</div>
                </div>
              )}
            </div>}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 12 }}>
          {[["💰","Fat. mês",fmt(monthTotals.rev),C.accentL],["📈","Lucro mês",fmt(monthTotals.prof),C.green],
            ["📦","Unidades",fmtN(monthTotals.units)+" un",C.yellow],
            ["📅","Dias c/ vendas",monthSales.filter(d=>calcDay(d).units>0).length+" dias",C.blue]].map(([ic,l,v,col])=>
            <div key={l} style={{ background: C.card, border: `1.5px solid ${C.border}`, borderRadius: 14, padding: "14px", borderTop: `3px solid ${col}` }}>
              <div style={{ fontSize: 18, marginBottom: 5 }}>{ic}</div>
              <div style={{ fontSize: 9, color: C.muted, textTransform: "uppercase", fontWeight: 700, letterSpacing: ".6px", marginBottom: 3 }}>{l}</div>
              <div style={{ fontSize: 16, fontWeight: 900, color: col }}>{v}</div>
            </div>
          )}
        </div>

        <div style={{ background: C.card, border: `1.5px solid ${C.border}`, borderRadius: 14, padding: "16px", marginBottom: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
            <div style={{ fontSize: 13, fontWeight: 800 }}>🎯 Meta mensal</div>
            <button onClick={() => setGoalModal(true)} style={{ background: C.card2, border: `1px solid ${C.border}`, borderRadius: 8, color: C.sub, cursor: "pointer", padding: "4px 10px", fontSize: 11, fontFamily: "inherit" }}>✏️</button>
          </div>
          <div style={{ height: 8, borderRadius: 10, background: C.border, overflow: "hidden", marginBottom: 5 }}>
            <div style={{ height: "100%", width: `${goalPct * 100}%`, background: goalPct >= 1 ? `linear-gradient(90deg,${C.green},#34d399)` : `linear-gradient(90deg,${C.accent},${C.accentL})`, borderRadius: 10, transition: "width .6s cubic-bezier(.34,1.56,.64,1)" }} />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: C.muted }}>
            <span>{fmt(monthTotals.rev)}</span>
            <span style={{ color: goalPct >= 1 ? C.green : C.accentL }}>{(goalPct * 100).toFixed(0)}% {goalPct >= 1 ? "✓ Batida!" : ""}</span>
            <span>Meta: {fmt(goal)}</span>
          </div>
        </div>

        {productRank.length > 0 && <div style={{ background: C.card, border: `1.5px solid ${C.border}`, borderRadius: 14, padding: "16px" }}>
          <div style={{ fontSize: 12, fontWeight: 800, color: C.sub, textTransform: "uppercase", letterSpacing: ".8px", marginBottom: 12 }}>Mais vendidos no mês</div>
          {productRank.map((f, i) => {
            const maxRev = productRank[0].rev || 1;
            return <div key={f.id} style={{ marginBottom: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4, fontSize: 12 }}>
                <span style={{ color: C.text, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "65%" }}>{f.name}</span>
                <span style={{ color: C.green, fontWeight: 800, flexShrink: 0 }}>{fmt(f.rev)}</span>
              </div>
              <div style={{ height: 5, borderRadius: 10, background: C.border }}>
                <div style={{ height: "100%", width: `${(f.rev / maxRev) * 100}%`, background: PAL[i % PAL.length], borderRadius: 10 }} />
              </div>
            </div>;
          })}
        </div>}
      </>}

      {view === "history" && <div>
        {[...sales].reverse().map(d => {
          const c = calcDay(d);
          const isToday = d.date === todayISO();
          const [exp, setExp] = useState(false);
          return <div key={d.date} style={{ marginBottom: 8 }}>
            <div onClick={() => c.units > 0 && setExp(p => !p)}
              style={{ background: isToday ? C.card2 : C.card, border: `1.5px solid ${isToday ? C.accent + "44" : C.border}`, borderRadius: exp ? "12px 12px 0 0" : 12, padding: "12px 14px", cursor: c.units > 0 ? "pointer" : "default" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  {isToday && <span style={{ fontSize: 9, background: C.accent, color: "#fff", borderRadius: 20, padding: "1px 7px", fontWeight: 800 }}>HOJE</span>}
                  <span style={{ fontSize: 12, color: C.sub }}>{fmtD(d.date)}</span>
                </div>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <span style={{ fontSize: 13, fontWeight: 800, color: c.units > 0 ? C.text : C.dim }}>{c.units > 0 ? fmt(c.rev) : "—"}</span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: c.units > 0 ? C.green : C.dim }}>{c.units > 0 ? "+" + fmt(c.prof) : "sem vendas"}</span>
                  <button onClick={e => { e.stopPropagation(); setForm(d); }} style={{ background: C.card2, border: `1px solid ${C.border}`, borderRadius: 7, color: C.sub, cursor: "pointer", padding: "3px 8px", fontSize: 11, fontFamily: "inherit" }}>✏️</button>
                </div>
              </div>
              {c.units > 0 && <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginTop: 6 }}>
                {d.entries.slice(0, 3).map(e => {
                  const f = formulas.find(f => f.id === e.formulaId); if (!f) return null;
                  const idx = formulas.indexOf(f);
                  return <Tag key={e.formulaId} color={PAL[idx % PAL.length]}>{f.name.split(" ")[0]} ×{e.qty}</Tag>;
                })}
                {d.entries.length > 3 && <Tag color={C.muted}>+{d.entries.length - 3}</Tag>}
              </div>}
            </div>
            {exp && c.units > 0 && <div style={{ background: C.card2, border: `1.5px solid ${C.border}`, borderTop: "none", borderRadius: "0 0 12px 12px", padding: "10px 14px" }}>
              {d.entries.map(e => {
                const f = formulas.find(f => f.id === e.formulaId); if (!f) return null;
                const idx = formulas.indexOf(f), c2 = calcFormula(f);
                return <div key={e.formulaId} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0", borderBottom: `1px solid ${C.border}` }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div style={{ width: 6, height: 6, borderRadius: "50%", background: PAL[idx % PAL.length] }} />
                    <span style={{ fontSize: 12, color: C.text }}>{f.name}</span>
                    <span style={{ fontSize: 11, color: C.muted }}>×{e.qty} {f.batchUnit || "un"}</span>
                  </div>
                  <div>
                    <span style={{ fontSize: 12, fontWeight: 700, color: C.text }}>{fmt(c2.sp * e.qty)}</span>
                    <span style={{ fontSize: 11, color: C.green, marginLeft: 6 }}>+{fmt(c2.profit * e.qty)}</span>
                  </div>
                </div>;
              })}
              {d.note && <div style={{ fontSize: 11, color: C.muted, marginTop: 6, fontStyle: "italic" }}>📝 {d.note}</div>}
            </div>}
          </div>;
        })}
      </div>}
    </div>

    {form && <DailySalesModal formulas={formulas} day={form} onSave={saveDay} onClose={() => setForm(null)} />}
    {goalModal && <GoalModal goal={goal} onSave={saveGoal} onClose={() => setGoalModal(false)} />}
  </div>;
}

function DailySalesModal({ formulas, day, onSave, onClose }) {
  const init    = formulas.map(f => { const found = day.entries?.find(e => e.formulaId === f.id); return { formulaId: f.id, qty: found ? found.qty : 0 }; });
  const [entries, setEntries] = useState(init);
  const [note, setNote]       = useState(day.note || "");
  const [saving, setSaving]   = useState(false);

  const setQty  = (id, v) => setEntries(p => p.map(e => e.formulaId === id ? { ...e, qty: Math.max(0, parseInt(v) || 0) } : e));
  const totals  = entries.reduce((a, e) => {
    const f = formulas.find(f => f.id === e.formulaId); if (!f || !e.qty) return a;
    const c = calcFormula(f); return { rev: a.rev + c.sp * e.qty, prof: a.prof + c.profit * e.qty, units: a.units + e.qty };
  }, { rev: 0, prof: 0, units: 0 });

  async function handleSave() {
    setSaving(true);
    await onSave(day.date, entries.filter(e => e.qty > 0), note);
    setSaving(false);
  }

  return <div style={{ position: "fixed", inset: 0, background: "rgba(100,100,140,.35)", zIndex: 300, display: "flex", alignItems: "flex-end", justifyContent: "center", backdropFilter: "blur(8px)" }}
    onClick={e => e.target === e.currentTarget && onClose()}>
    <div style={{ background: C.card, border: `2px solid ${C.border}`, borderRadius: "22px 22px 0 0", width: "100%", maxWidth: 540, maxHeight: "90vh", display: "flex", flexDirection: "column" }}>
      <div style={{ padding: "18px 20px 14px", borderBottom: `1px solid ${C.border}` }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: ".8px", marginBottom: 2 }}>
              {new Date(day.date + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" })}
            </div>
            <div style={{ fontSize: 17, fontWeight: 900 }}>🛒 Lançar Vendas do Dia</div>
          </div>
          <button onClick={onClose} style={{ background: C.card2, border: "none", borderRadius: 9, color: C.sub, cursor: "pointer", padding: "5px 11px", fontSize: 13, fontFamily: "inherit" }}>✕</button>
        </div>
      </div>
      <div style={{ overflowY: "auto", flex: 1, padding: "14px 20px" }}>
        {totals.units > 0 && <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8, marginBottom: 14 }}>
          {[["Faturamento", fmt(totals.rev), C.accentL], ["Lucro", fmt(totals.prof), C.green], ["Unidades", fmtN(totals.units), C.yellow]].map(([l, v, c]) =>
            <div key={l} style={{ background: C.card2, borderRadius: 10, padding: "10px 6px", textAlign: "center", border: `1.5px solid ${c}33` }}>
              <div style={{ fontSize: 9, color: C.muted, textTransform: "uppercase", fontWeight: 700, letterSpacing: ".6px", marginBottom: 2 }}>{l}</div>
              <div style={{ fontSize: 14, fontWeight: 900, color: c }}>{v}</div>
            </div>
          )}
        </div>}
        {formulas.map((f, i) => {
          const e = entries.find(e => e.formulaId === f.id), qty = e?.qty || 0;
          const c = calcFormula(f);
          return <div key={f.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", background: qty > 0 ? C.card2 : "transparent", borderRadius: 12, marginBottom: 6, border: `1.5px solid ${qty > 0 ? PAL[i % PAL.length] + "44" : C.border}`, transition: "all .2s" }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: PAL[i % PAL.length], flexShrink: 0 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: C.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.name}</div>
              <div style={{ fontSize: 10, color: C.muted }}>{qty > 0 ? `${fmt(c.sp * qty)} · lucro ${fmt(c.profit * qty)}` : `${fmt(c.sp)}/${f.batchUnit || "un"}`}</div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
              <button onClick={() => setQty(f.id, qty - 1)} disabled={qty === 0}
                style={{ width: 26, height: 26, borderRadius: "50%", background: qty > 0 ? C.card2 : "transparent", border: `1.5px solid ${C.border2}`, color: qty > 0 ? C.text : C.dim, cursor: qty > 0 ? "pointer" : "not-allowed", fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "inherit" }}>−</button>
              <input type="number" value={qty} onChange={e => setQty(f.id, e.target.value)} min="0"
                style={{ width: 44, textAlign: "center", padding: "5px 4px", borderRadius: 8, fontSize: 13, fontWeight: 800, background: C.card2, border: `2px solid ${qty > 0 ? PAL[i % PAL.length] + "66" : C.border}`, color: C.text, outline: "none", fontFamily: "inherit" }} />
              <button onClick={() => setQty(f.id, qty + 1)}
                style={{ width: 26, height: 26, borderRadius: "50%", background: C.card2, border: `1.5px solid ${PAL[i % PAL.length]}66`, color: PAL[i % PAL.length], cursor: "pointer", fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "inherit" }}>+</button>
            </div>
          </div>;
        })}
        <textarea value={note} onChange={e => setNote(e.target.value)} placeholder="📝 Observação (mercado, encomenda, feira...)"
          style={{ width: "100%", boxSizing: "border-box", padding: "10px 12px", borderRadius: 10, fontSize: 12, background: C.card2, border: `1.5px solid ${C.border}`, color: C.text, outline: "none", fontFamily: "inherit", resize: "none", height: 56, marginTop: 4 }} />
      </div>
      <div style={{ padding: "12px 20px 20px", borderTop: `1px solid ${C.border}`, display: "flex", gap: 8 }}>
        <Btn outline onClick={onClose}>Cancelar</Btn>
        <Btn full onClick={handleSave} color={C.green} disabled={saving || totals.units === 0}>
          {saving ? "Salvando..." : "💾 Salvar" + (totals.units > 0 ? " — " + fmt(totals.rev) : "")}
        </Btn>
      </div>
    </div>
  </div>;
}

function GoalModal({ goal, onSave, onClose }) {
  const [val, setVal] = useState(String(goal));
  return <div style={{ position: "fixed", inset: 0, background: "rgba(100,100,140,.35)", zIndex: 300, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}
    onClick={e => e.target === e.currentTarget && onClose()}>
    <div style={{ background: C.card, border: `2px solid ${C.border}`, borderRadius: 20, padding: "26px 24px", width: "100%", maxWidth: 340, boxShadow: "0 16px 48px rgba(0,0,0,.15)" }}>
      <div style={{ fontSize: 17, fontWeight: 900, marginBottom: 16 }}>🎯 Meta Mensal</div>
      <input type="number" value={val} onChange={e => setVal(e.target.value)} min="0"
        style={{ width: "100%", boxSizing: "border-box", padding: "13px 16px", borderRadius: 12, fontSize: 20, fontWeight: 900, background: C.card2, border: `2px solid ${C.accent}`, color: C.text, outline: "none", fontFamily: "inherit", textAlign: "center" }} />
      <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
        <Btn outline full onClick={onClose}>Cancelar</Btn>
        <Btn full onClick={() => onSave(parseFloat(val) || 0)} color={C.accent}>Salvar</Btn>
      </div>
    </div>
  </div>;
}

/* ════════════════════════════════════════════════════════════════
   REPORT TAB
════════════════════════════════════════════════════════════════ */
function ReportTab({ formulas, sales }) {
  const [sort, setSort]         = useState("profit");
  const [detail, setDetail]     = useState(null);
  const [detailTab, setDetailTab] = useState("custos");

  const thisMonth = new Date().toISOString().slice(0, 7);
  const enriched  = formulas.map((f, i) => {
    const c = calcFormula(f);
    let soldQty = 0, soldRev = 0, soldProf = 0;
    sales.filter(d => d.date.startsWith(thisMonth)).forEach(d => {
      const e = d.entries.find(e => e.formulaId === f.id); if (!e) return;
      soldQty += e.qty; soldRev += c.sp * e.qty; soldProf += c.profit * e.qty;
    });
    return { ...f, calc: c, color: PAL[i % PAL.length], soldQty, soldRev, soldProf };
  });

  const sortFns = { profit: (a, b) => b.calc.profit - a.calc.profit, margin: (a, b) => b.calc.mg - a.calc.mg, revenue: (a, b) => b.soldRev - a.soldRev, price: (a, b) => b.calc.sp - a.calc.sp };
  const sorted  = [...enriched].sort(sortFns[sort]);
  const best    = [...enriched].sort((a, b) => b.calc.profit - a.calc.profit)[0];
  const totalRev  = enriched.reduce((s, f) => s + f.soldRev, 0);
  const totalProf = enriched.reduce((s, f) => s + f.soldProf, 0);
  const avgMargin = enriched.reduce((s, f) => s + f.calc.mg, 0) / (enriched.length || 1);
  const d = detail ? enriched.find(f => f.id === detail) : null;

  return <div style={{ paddingBottom: 80 }}>
    <div style={{ background: C.card, borderBottom: `1.5px solid ${C.border}`, padding: "14px 18px", position: "sticky", top: 0, zIndex: 50 }}>
      <div style={{ fontSize: 18, fontWeight: 900, marginBottom: 2 }}>📊 Relatório</div>
      <div style={{ fontSize: 11, color: C.muted }}>Mês atual · toque para detalhar</div>
    </div>

    <div style={{ padding: "14px 16px" }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
        {[["💰","Fat. realizado",fmt(totalRev),C.accentL],["📈","Lucro realizado",fmt(totalProf),C.green],
          ["📊","Margem média",fmtP(avgMargin),profColor(avgMargin)],
          ["🏆","Mais lucrativa",best?.name||"—",C.yellow]].map(([ic,l,v,col])=>
          <div key={l} style={{ background: C.card, border: `1.5px solid ${C.border}`, borderRadius: 14, padding: "14px", borderTop: `3px solid ${col}` }}>
            <div style={{ fontSize: 18, marginBottom: 5 }}>{ic}</div>
            <div style={{ fontSize: 9, color: C.muted, textTransform: "uppercase", fontWeight: 700, letterSpacing: ".6px", marginBottom: 3 }}>{l}</div>
            <div style={{ fontSize: 15, fontWeight: 900, color: col, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{v}</div>
          </div>
        )}
      </div>

      <div style={{ display: "flex", gap: 6, marginBottom: 12, overflowX: "auto", paddingBottom: 2 }}>
        {[["profit","💰 Lucro/un"],["margin","📊 Margem"],["revenue","📦 Vendas mês"],["price","💸 Preço"]].map(([id,l])=>
          <button key={id} onClick={() => setSort(id)}
            style={{ flexShrink: 0, padding: "5px 12px", borderRadius: 20, border: `1.5px solid ${sort===id?C.accent:C.border}`, background: sort===id?`${C.accent}22`:"transparent", color: sort===id?C.accentL:C.muted, cursor: "pointer", fontSize: 11, fontWeight: 700, fontFamily: "inherit" }}>{l}</button>
        )}
      </div>

      {sorted.map((f, i) => {
        const medals = ["🥇","🥈","🥉"];
        return <div key={f.id} onClick={() => { setDetail(f.id); setDetailTab("custos"); }}
          style={{ background: C.card, border: `1.5px solid ${f.color}33`, borderRadius: 14, padding: "14px 16px", marginBottom: 8, cursor: "pointer", transition: "border-color .15s" }}
          onMouseOver={e => e.currentTarget.style.borderColor = f.color + "88"}
          onMouseOut={e => e.currentTarget.style.borderColor = f.color + "33"}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 18 }}>{i < 3 ? medals[i] : i + 1}</span>
              <div>
                <div style={{ fontSize: 14, fontWeight: 800, color: C.text }}>{f.name}</div>
                <div style={{ fontSize: 11, color: C.muted }}>{f.category}{f.cureTime && f.cureTime !== "—" ? " · ⏳ " + f.cureTime : ""}</div>
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 16, fontWeight: 900, color: C.green }}>{fmt(f.calc.profit)}<span style={{ fontSize: 10, color: C.muted }}>/{f.batchUnit||"un"}</span></div>
              <div style={{ fontSize: 11, background: `${profColor(f.calc.mg)}22`, color: profColor(f.calc.mg), borderRadius: 20, padding: "1px 8px", marginTop: 2 }}>{fmtP(f.calc.mg)} · {profLabel(f.calc.mg)}</div>
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 6 }}>
            {[["Preço",fmt(f.calc.sp),C.text],["Fat. mês",f.soldRev>0?fmt(f.soldRev):"—",f.soldRev>0?C.accentL:C.muted],["Lucro mês",f.soldProf>0?fmt(f.soldProf):"—",f.soldProf>0?C.green:C.muted]].map(([l,v,col])=>
              <div key={l} style={{ background: C.card2, borderRadius: 8, padding: "7px", textAlign: "center" }}>
                <div style={{ fontSize: 9, color: C.muted, textTransform: "uppercase", fontWeight: 700, letterSpacing: ".5px", marginBottom: 2 }}>{l}</div>
                <div style={{ fontSize: 12, fontWeight: 800, color: col }}>{v}</div>
              </div>
            )}
          </div>
        </div>;
      })}

      {enriched.some(f => f.calc.mg < 30) && <div style={{ background: "#fff8f0", border: `1.5px solid ${C.yellow}44`, borderRadius: 12, padding: "12px 14px", display: "flex", gap: 10, marginTop: 4 }}>
        <span style={{ fontSize: 18 }}>⚠️</span>
        <div>
          <div style={{ fontSize: 12, fontWeight: 800, color: C.yellow, marginBottom: 2 }}>Margem baixa detectada</div>
          <div style={{ fontSize: 11, color: C.sub, lineHeight: 1.5 }}>{enriched.filter(f=>f.calc.mg<30).map(f=>f.name).join(", ")} com margem abaixo de 30%.</div>
        </div>
      </div>}
    </div>

    {/* Detail drawer */}
    {d && <div style={{ position: "fixed", inset: 0, zIndex: 200, display: "flex" }} onClick={() => setDetail(null)}>
      <div style={{ flex: 1, background: "rgba(100,100,140,.25)", backdropFilter: "blur(4px)" }} />
      <div style={{ width: "100%", maxWidth: 420, background: C.card, borderLeft: `2px solid ${d.color}44`, overflowY: "auto" }} onClick={e => e.stopPropagation()}>
        <div style={{ background: `linear-gradient(135deg,${d.color}cc,${d.color}88)`, padding: "18px 20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
            <div>
              <div style={{ fontSize: 11, color: "rgba(255,255,255,.7)", marginBottom: 2 }}>{d.category}</div>
              <div style={{ fontSize: 18, fontWeight: 900, color: "#fff" }}>{d.name}</div>
              {d.cureTime && d.cureTime !== "—" && <div style={{ fontSize: 11, color: "rgba(255,255,255,.7)", marginTop: 2 }}>⏳ {d.cureTime}</div>}
            </div>
            <button onClick={() => setDetail(null)} style={{ background: "rgba(255,255,255,.2)", border: "none", borderRadius: 8, color: "#fff", cursor: "pointer", padding: "5px 10px", fontSize: 13, fontFamily: "inherit" }}>✕</button>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {[["Preço",fmt(d.calc.sp)],["Lucro/"+(d.batchUnit||"un"),fmt(d.calc.profit)],["Margem",fmtP(d.calc.mg)]].map(s=>
              <div key={s[0]} style={{ background: "rgba(255,255,255,.2)", borderRadius: 10, padding: "7px 12px" }}>
                <div style={{ fontSize: 9, color: "rgba(255,255,255,.7)", marginBottom: 1 }}>{s[0]}</div>
                <div style={{ fontSize: 14, fontWeight: 900, color: "#fff" }}>{s[1]}</div>
              </div>
            )}
          </div>
        </div>
        <div style={{ display: "flex", borderBottom: `1.5px solid ${C.border}` }}>
          {[["custos","Custos"],["insumos","Insumos"],["historico","Histórico"],["vendas","Vendas"]].map(([id,l])=>
            <button key={id} onClick={() => setDetailTab(id)}
              style={{ flex: 1, padding: "10px 0", background: "transparent", border: "none", borderBottom: detailTab===id?`2px solid ${d.color}`:"2px solid transparent", color: detailTab===id?d.color:C.muted, cursor: "pointer", fontSize: 11, fontWeight: 700, fontFamily: "inherit" }}>{l}</button>
          )}
        </div>
        <div style={{ padding: "16px 20px" }}>
          {detailTab === "custos" && <div>
            {[["Insumos",d.calc.ti,d.calc.tc,C.accent],["Mão de obra",d.calc.lb,d.calc.tc,C.blue],["Embalagem/outros",d.calc.ot,d.calc.tc,C.yellow]].map(([l,v,tot,c])=>
              <div key={l} style={{ marginBottom: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5, fontSize: 12 }}>
                  <span style={{ color: C.muted }}>{l}</span><span style={{ fontWeight: 700, color: c }}>{fmt(v)}</span>
                </div>
                <div style={{ height: 5, borderRadius: 10, background: C.border }}>
                  <div style={{ height: "100%", width: `${tot>0?Math.min(v/tot*100,100):0}%`, background: c, borderRadius: 10 }} />
                </div>
              </div>
            )}
            <div style={{ background: C.card2, border: `1.5px solid ${d.color}33`, borderRadius: 12, padding: "14px", marginTop: 8 }}>
              {[["Custo total lote",fmt(d.calc.tc),C.text],["Rendimento",d.calc.yl+" "+(d.batchUnit||"un"),C.text],["Lucro do lote",fmt(d.calc.profitTotal),C.green]].map(([l,v,c])=>
                <div key={l} style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, fontSize: 13 }}>
                  <span style={{ color: C.muted }}>{l}</span><span style={{ fontWeight: 800, color: c }}>{v}</span>
                </div>
              )}
            </div>
          </div>}
          {detailTab === "insumos" && <div>
            {d.ingredients.map((ing, i) => {
              const cost = insumoCost(ing), pct = d.calc.ti > 0 ? cost / d.calc.ti : 0;
              return <div key={ing.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0", borderBottom: `1px solid ${C.border}` }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: PAL[i%PAL.length], flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: C.text, marginBottom: 3 }}>{ing.name}</div>
                  <div style={{ fontSize: 10, color: C.muted }}>{ing.usedQty}{ing.usedUnit} usados</div>
                  <div style={{ height: 4, borderRadius: 10, background: C.border, marginTop: 4 }}>
                    <div style={{ height: "100%", width: `${pct*100}%`, background: PAL[i%PAL.length], borderRadius: 10 }} />
                  </div>
                </div>
                <div style={{ textAlign: "right", flexShrink: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 800, color: PAL[i%PAL.length] }}>{fmt(cost)}</div>
                  <div style={{ fontSize: 10, color: C.muted }}>{(pct*100).toFixed(0)}%</div>
                </div>
              </div>;
            })}
          </div>}
          {detailTab === "historico" && <div>
            {[...(d.priceHistory||[])].reverse().map((h,i,arr)=>{
              const prev = arr[i+1], diff = prev ? h.price - prev.price : null;
              return <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: `1px solid ${C.border}` }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 800, color: C.text }}>{fmt(h.price)}</div>
                  <div style={{ fontSize: 10, color: C.muted }}>{new Date(h.date).toLocaleDateString("pt-BR")} · {h.margin}% margem</div>
                </div>
                {diff !== null && <span style={{ fontSize: 13, fontWeight: 700, color: diff>0?C.green:C.red }}>{diff>0?"+":""}{fmt(diff)}</span>}
              </div>;
            })}
          </div>}
          {detailTab === "vendas" && <div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 14 }}>
              {[["Vendido mês",d.soldQty+" "+(d.batchUnit||"un"),C.yellow],["Fat. mês",fmt(d.soldRev),C.accentL],["Lucro mês",fmt(d.soldProf),C.green],["Ticket médio",d.soldQty>0?fmt(d.soldRev/d.soldQty):"—",C.text]].map(([l,v,c])=>
                <div key={l} style={{ background: C.card2, borderRadius: 10, padding: "10px", textAlign: "center", border: `1.5px solid ${c}33` }}>
                  <div style={{ fontSize: 9, color: C.muted, textTransform: "uppercase", fontWeight: 700, letterSpacing: ".5px", marginBottom: 3 }}>{l}</div>
                  <div style={{ fontSize: 14, fontWeight: 900, color: c }}>{v}</div>
                </div>
              )}
            </div>
          </div>}
        </div>
      </div>
    </div>}
  </div>;
}

/* ════════════════════════════════════════════════════════════════
   AUTH SCREEN — usa Supabase Auth real
════════════════════════════════════════════════════════════════ */
function AuthScreen({ onSuccess }) {
  const [mode, setMode]       = useState("login");
  const [email, setEmail]     = useState("");
  const [pw, setPw]           = useState("");
  const [confirm, setConfirm] = useState("");
  const [errs, setErrs]       = useState({});
  const [loading, setLoading] = useState(false);

  function validate() {
    const e = {};
    if (!email.includes("@"))             e.email    = "E-mail inválido";
    if (pw.length < 6)                    e.password = "Mínimo 6 caracteres";
    if (mode === "register" && pw !== confirm) e.confirm = "Senhas não conferem";
    setErrs(e);
    return !Object.keys(e).length;
  }

  async function handle() {
    if (!validate()) return;
    setLoading(true);
    try {
      if (mode === "login") {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password: pw });
        if (error) { setErrs({ email: error.message }); return; }
        onSuccess(data.user);
      } else {
        const { data, error } = await supabase.auth.signUp({ email, password: pw });
        if (error) { setErrs({ email: error.message }); return; }
        // signUp pode exigir confirmação de e-mail — checamos se já tem sessão
        if (data.session) {
          onSuccess(data.user);
        } else {
          setErrs({ email: "Confirme seu e-mail antes de entrar." });
        }
      }
    } finally {
      setLoading(false);
    }
  }

  return <div style={{ minHeight: "100vh", background: C.bg, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
    <div style={{ width: "100%", maxWidth: 380 }}>
      <div style={{ textAlign: "center", marginBottom: 28 }}>
        <div style={{ fontSize: 52, marginBottom: 10 }}>🧼</div>
        <div style={{ fontSize: 26, fontWeight: 900, color: C.text, letterSpacing: "-1px" }}>SabãoCalc</div>
        <div style={{ fontSize: 13, color: C.muted, marginTop: 4 }}>Precificação profissional para saboaria artesanal</div>
      </div>
      <div style={{ background: C.card, border: `2px solid ${C.border}`, borderRadius: 20, padding: "28px 24px", boxShadow: "0 8px 32px rgba(109,90,255,.08)" }}>
        <div style={{ display: "flex", background: C.card2, borderRadius: 12, padding: 3, border: `1.5px solid ${C.border}`, marginBottom: 22 }}>
          {[["login","Entrar"],["register","Criar conta"]].map(([id,l])=>
            <button key={id} onClick={()=>{setMode(id);setErrs({});}}
              style={{ flex:1, padding:"8px 0", borderRadius:10, border:"none", fontFamily:"inherit", background:mode===id?C.accent:"transparent", color:mode===id?"#fff":C.muted, cursor:"pointer", fontSize:13, fontWeight:700, transition:"all .15s" }}>{l}</button>
          )}
        </div>
        <Inp label="E-mail" type="email" placeholder="seu@email.com" value={email} onChange={e=>setEmail(e.target.value)} error={errs.email} />
        <Inp label="Senha" type="password" placeholder="••••••••" value={pw} onChange={e=>setPw(e.target.value)} error={errs.password} />
        {mode==="register" && <Inp label="Confirmar senha" type="password" placeholder="••••••••" value={confirm} onChange={e=>setConfirm(e.target.value)} error={errs.confirm}/>}
        <Btn full onClick={handle} disabled={loading} color={C.accent}>{loading ? "Aguarde..." : mode==="login" ? "Entrar →" : "Criar conta →"}</Btn>
      </div>
    </div>
  </div>;
}

/* ════════════════════════════════════════════════════════════════
   ROOT — carrega dados do Supabase ao entrar
════════════════════════════════════════════════════════════════ */
export default function SabaoCalcApp() {
  const [user, setUser]                 = useState(null);
  const [ready, setReady]               = useState(false);
  const [loading, setLoading]           = useState(false);
  const [tab, setTab]                   = useState("home");
  const [editingFormula, setEditingFormula] = useState(null);
  const [showForm, setShowForm]         = useState(false);
  const [formulas, setFormulas]         = useState([]);
  const [sales, setSales]               = useState([]);
  const [goal, setGoal]                 = useState(0);
  const [toast, setToast]               = useState(null);
  const [launchForm, setLaunchForm]     = useState(false);

  /* ── 1. Verificar sessão ao abrir o app ── */
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setUser(data.session.user);
      setReady(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  /* ── 2. Carregar dados quando usuário logar ── */
  useEffect(() => {
    if (!user) { setFormulas([]); setSales([]); setGoal(0); return; }
    setLoading(true);

    Promise.all([
      // Fórmulas
      supabase.from("formulas").select("*").eq("user_id", user.id).order("created_at"),
      // Vendas dos últimos 60 dias
      supabase.from("sales").select("*").eq("user_id", user.id)
        .gte("date", new Date(Date.now() - 60*24*60*60*1000).toISOString().slice(0,10))
        .order("date"),
      // Meta
      supabase.from("settings").select("goal").eq("user_id", user.id).single(),
    ]).then(([fRes, sRes, gRes]) => {
      if (fRes.data)  setFormulas(fRes.data.map(rowToFormula));
      if (sRes.data)  setSales(sRes.data.map(rowToSale));
      if (gRes.data)  setGoal(gRes.data.goal || 0);
      setLoading(false);
    });
  }, [user]);

  /* ── 3. Salvar fórmula no Supabase ── */
  async function saveFormula(f) {
    const { error } = await supabase.from("formulas").upsert(formulaToRow(f, user.id));
    if (error) { setToast({ msg: "Erro ao salvar: " + error.message, type: "error" }); return; }
    setFormulas(prev => prev.find(p => p.id === f.id) ? prev.map(p => p.id === f.id ? f : p) : [...prev, f]);
    setShowForm(false); setEditingFormula(null);
    setToast({ msg: "Fórmula salva!", type: "success" });
  }

  /* ── 4. Excluir fórmula ── */
  async function deleteFormula(id) {
    const { error } = await supabase.from("formulas").delete().eq("id", id).eq("user_id", user.id);
    if (!error) { setFormulas(prev => prev.filter(f => f.id !== id)); setToast({ msg: "Fórmula excluída.", type: "success" }); }
  }

  /* ── 5. Duplicar fórmula ── */
  async function duplicateFormula(f) {
    const copy = { ...f, id: uid(), name: f.name + " (cópia)", priceHistory: [], createdAt: new Date().toISOString() };
    const { error } = await supabase.from("formulas").upsert(formulaToRow(copy, user.id));
    if (error) { setToast({ msg: "Erro ao duplicar.", type: "error" }); return; }
    setFormulas(prev => [...prev, copy]);
    setToast({ msg: "Fórmula duplicada!", type: "success" });
  }

  /* ── 6. Importar fórmula compartilhada via URL ── */
  useEffect(() => {
    if (!user) return;
    const params = new URLSearchParams(window.location.search);
    const raw    = params.get("formula");
    if (!raw) return;
    try {
      const imported = JSON.parse(decodeURIComponent(escape(atob(raw))));
      const copy = { ...imported, id: uid(), name: imported.name + " (importada)", priceHistory: [], createdAt: new Date().toISOString() };
      setEditingFormula(copy);
      setShowForm(false);
      window.history.replaceState({}, "", window.location.pathname);
      setToast({ msg: "Fórmula importada! Revise e salve.", type: "success" });
    } catch { /* link inválido, ignora */ }
  }, [user]);
  async function handleLogout() {
    await supabase.auth.signOut();
    setUser(null);
  }

  if (!ready) return null;

  if (!user) return <>
    <style>{globalStyle}</style>
    <AuthScreen onSuccess={setUser} />
  </>;

  if (showForm || editingFormula) return <>
    <style>{formStyle}</style>
    <FormulaForm initial={editingFormula} onSave={saveFormula} onCancel={() => { setShowForm(false); setEditingFormula(null); }} />
  </>;

  const todaySalesObj = sales.find(d => d.date === todayISO()) || { date: todayISO(), entries: [], note: "" };

  return <>
    <style>{appStyle}</style>
    <div style={{ minHeight: "100vh", background: C.bg, color: C.text, maxWidth: 600, margin: "0 auto", position: "relative" }}>
      {/* Topbar */}
      <div style={{ background: C.card, borderBottom: `1.5px solid ${C.border}`, padding: "10px 18px", display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 99 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 20 }}>🧼</span>
          <span style={{ fontSize: 16, fontWeight: 900 }}>SabãoCalc</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 11, color: C.muted, overflow: "hidden", textOverflow: "ellipsis", maxWidth: 140, whiteSpace: "nowrap" }}>{user.email}</span>
          <button onClick={handleLogout} style={{ background: C.card2, border: `1px solid ${C.border}`, borderRadius: 8, color: C.muted, cursor: "pointer", padding: "4px 10px", fontSize: 11, fontFamily: "inherit" }}>Sair</button>
        </div>
      </div>

      <div style={{ overflowY: "auto", height: "calc(100vh - 108px)" }}>
        {loading
          ? <Spinner />
          : <>
            {tab === "home"     && <HomeTab formulas={formulas} sales={sales} goal={goal} setTab={setTab} onNewFormula={() => setShowForm(true)} onLaunchToday={() => setLaunchForm(true)} />}
            {tab === "formulas" && <FormulasTab formulas={formulas} onNew={() => setShowForm(true)} onEdit={f => setEditingFormula(f)} onDelete={deleteFormula} onDuplicate={duplicateFormula} />}
            {tab === "sales"    && <SalesTab formulas={formulas} sales={sales} setSales={setSales} goal={goal} setGoal={setGoal} userId={user.id} />}
            {tab === "report"   && <ReportTab formulas={formulas} sales={sales} />}
          </>
        }
      </div>

      <BottomNav tab={tab} setTab={setTab} />
    </div>

    {launchForm && <DailySalesModal formulas={formulas} day={todaySalesObj}
      onSave={async (date, entries, note) => {
        const { error } = await supabase.from("sales").upsert(
          { user_id: user.id, date, entries, note },
          { onConflict: "user_id,date" }
        );
        if (!error) {
          setSales(prev => {
            if (prev.find(d => d.date === date)) return prev.map(d => d.date === date ? { ...d, entries, note } : d);
            return [...prev, { date, entries, note }].sort((a, b) => a.date.localeCompare(b.date));
          });
        }
        setLaunchForm(false);
      }} onClose={() => setLaunchForm(false)} />}

    {toast && <Toast msg={toast.msg} type={toast.type} onDone={() => setToast(null)} />}
  </>;
}

/* ════════════════════════════════════════════════════════════════
   CSS GLOBAL
════════════════════════════════════════════════════════════════ */
const base = `@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800;900&display=swap');*{font-family:'DM Sans',system-ui,sans-serif;box-sizing:border-box;margin:0;padding:0;}`;
const globalStyle = base;
const formStyle   = base + `input[type=range]{-webkit-appearance:none;height:5px;border-radius:10px;background:#e2e6f0;}input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:20px;height:20px;border-radius:50%;background:#6d5aff;cursor:pointer;}select option{background:#ffffff;}`;
const appStyle    = base + `::-webkit-scrollbar{width:4px}::-webkit-scrollbar-thumb{background:#c8cfe0;border-radius:10px}select option{background:#ffffff;}input[type=number]::-webkit-inner-spin-button{-webkit-appearance:none;}`;
