"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { FantasyTrend, MarketStep, MovementBars } from "./charts";
import { LiveOdds } from "./live-odds";
import { toHistogram } from "@/lib/analytics";
import type { Player } from "@/lib/types";

export function PlayerDetail({ player }: { player: Player }) {
  const [period, setPeriod] = useState("7d");
  const [provider, setProvider] = useState("all");
  const history = player.fantasy.history;
  const markets = player.markets.filter((item) => provider === "all" || item.provider === provider);
  const currentBoard = useMemo(() => {
    const latestByMarket = new Map<string, (typeof markets)[number]>();
    for (const item of markets) latestByMarket.set(`${item.provider}|${item.market}|${item.side}`, item);
    return Array.from(latestByMarket.values()).sort((a, b) => a.provider.localeCompare(b.provider) || a.market.localeCompare(b.market));
  }, [markets]);
  const fantasyWindow = history.slice(period === "24h" ? -2 : period === "30d" ? 28 : -8);
  const changeValues = (values: number[]) => values.slice(1).map((value, index) => value - values[index]);
  const fantasyHistograms = [
    ["ADP change", changeValues(fantasyWindow.map((item) => item.adp)), 0.25, "var(--green)"],
    ["Salary change", changeValues(fantasyWindow.map((item) => item.salary)), 2, "var(--blue)"],
    ["Roster % change", changeValues(fantasyWindow.map((item) => item.rostered)), 0.5, "var(--amber)"],
    ["Rank change", changeValues(fantasyWindow.map((item) => item.rank)), 1, "var(--red)"],
  ] as const;
  const marketChanges = (field: "line" | "american" | "implied") => {
    const groups = new Map<string, number[]>();
    markets.forEach((item) => { const key = `${item.provider}|${item.market}|${item.side}`; const list = groups.get(key) ?? []; if (item[field] !== null) list.push(item[field] as number); groups.set(key, list); });
    return Array.from(groups.values()).flatMap((values) => changeValues(values));
  };
  const sportsbookHistograms = [
    ["Line change", marketChanges("line"), 0.5, "var(--red)"],
    ["American price change", marketChanges("american"), 10, "var(--blue)"],
    ["Implied probability change", marketChanges("implied"), 1, "var(--amber)"],
  ] as const;
  const adpMoves = useMemo(() => history.slice(period === "24h" ? -2 : period === "30d" ? 28 : -8).map((item, index, arr) => ({ capturedAt: item.capturedAt, label: new Date(item.capturedAt).toLocaleDateString("es-MX", { day: "2-digit", month: "short" }), count: index ? Number((item.adp - arr[index - 1].adp).toFixed(2)) : 0 })), [history, period]);
  const fantasyChanges = useMemo(() => history.slice(1).map((current, index) => {
    const previous = history[index];
    const changes = [
      ["ADP", current.adp - previous.adp],
      ["salario", current.salary - previous.salary],
      ["roster", current.rostered - previous.rostered],
      ["rank", current.rank - previous.rank],
    ].filter(([, value]) => value !== 0);
    return changes.length ? { capturedAt: current.capturedAt, source: "Fantasy", detail: changes.map(([label, value]) => `${label} ${Number(value).toFixed(2)}`).join(" · "), market: "ESPN", reading: "Cambio registrado" } : null;
  }).filter(Boolean), [history]);
  const marketChangeEvents = useMemo(() => {
    const grouped = new Map<string, typeof markets>();
    markets.forEach((item) => { const key = `${item.provider}|${item.market}|${item.side}`; grouped.set(key, [...(grouped.get(key) ?? []), item]); });
    return Array.from(grouped.values()).flatMap((points) => points.slice(1).map((current, index) => {
      const previous = points[index];
      const changes = [
        ["línea", current.line !== null && previous.line !== null ? current.line - previous.line : null],
        ["momio", current.american - previous.american],
        ["prob.", current.implied - previous.implied],
      ].filter(([, value]) => value !== null && value !== 0);
      return changes.length ? { capturedAt: current.capturedAt, source: "Sportsbook", detail: changes.map(([label, value]) => `${label} ${Number(value).toFixed(2)}`).join(" · "), market: `${current.provider} · ${current.market} · ${current.side}`, reading: "Cambio registrado" } : null;
    })).filter(Boolean);
  }, [markets]);
  const changeLedger = [...fantasyChanges, ...marketChangeEvents].sort((a, b) => b!.capturedAt.localeCompare(a!.capturedAt)).slice(0, 8);

  return <div className="page">
    <div style={{ marginBottom: 15 }}><Link href="/players" className="panel-note">← Volver a player explorer</Link></div>
    <section className="panel player-hero"><span className="player-avatar">{player.teamAbbr}</span><div><div className="eyebrow">{player.position} · {player.team}</div><h2>{player.fullName}</h2><p>ESPN {player.espnId || "—"} · MetaBet {player.metabetId || "—"} · <span className={player.matchStatus === "pending_review" ? "warning" : "positive"}>{player.matchStatus} · {Math.round(player.matchConfidence * 100)}%</span></p>{player.metabetId && <LiveOdds playerId={player.metabetId} />}</div><aside>Last capture<br /><strong style={{ color: "var(--text)" }}>{new Date().toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })} local</strong></aside></section>
    <div className="detail-metrics"><DetailMetric label="ADP" value={player.fantasy.adp} change={player.fantasy.adpChange} accent="var(--green)" /><DetailMetric label="Avg salary" value={`$${player.fantasy.salary}`} change={player.fantasy.salaryChange} accent="var(--blue)" /><DetailMetric label="Rostered" value={`${player.fantasy.rostered}%`} change={player.fantasy.rosteredChange} accent="var(--amber)" /><DetailMetric label="Fantasy rank" value={`#${player.fantasy.rank}`} change={player.fantasy.rankChange} accent="var(--red)" /></div>
    <div className="grid-2"><section className="panel"><div className="panel-head"><div><div className="eyebrow">Fantasy tape</div><div className="panel-title">ADP / rank timeline</div><div className="panel-note">Rank invertido para hacer visible la mejora.</div></div><select className="select" value={period} onChange={(e) => setPeriod(e.target.value)}><option value="24h">24h</option><option value="7d">7d</option><option value="30d">30d</option></select></div><div className="chart-wrap tall"><FantasyTrend history={history} /></div><div className="legend"><span style={{ "--c": "#4ae176" } as React.CSSProperties}>ADP</span><span style={{ "--c": "#7aa8ff" } as React.CSSProperties}>Rank</span></div></section><section className="panel"><div className="panel-head"><div><div className="eyebrow">Fantasy histogram</div><div className="panel-title">Distribución de cambio ADP</div></div><span className="pill green">{period}</span></div><div className="chart-wrap tall"><MovementBars data={adpMoves.map((item) => ({ label: item.label, count: Math.abs(item.count) }))} /></div><p className="panel-note">El histograma cuenta magnitudes de movimiento; la línea temporal conserva el orden exacto.</p></section></div>
    <section><div className="eyebrow" style={{ marginTop: 22 }}>Fantasy movement distributions</div><div className="histogram-grid">{fantasyHistograms.map(([label, values, binSize, color]) => <HistogramPanel key={label} label={label} values={values} binSize={binSize} color={color} />)}</div></section>
    <div className="grid-2"><section className="panel"><div className="panel-head"><div><div className="eyebrow">Sportsbook tape</div><div className="panel-title">Step-line por operador</div><div className="panel-note">Cada punto conserva timestamp y fuente.</div></div><select className="select" value={provider} onChange={(e) => setProvider(e.target.value)}><option value="all">Todos</option>{Array.from(new Set(player.markets.map((market) => market.provider))).sort().map((item) => <option key={item}>{item}</option>)}</select></div>{markets.length ? <div className="chart-wrap tall"><MarketStep markets={markets} /></div> : <div className="empty"><div><strong>Sin mercados disponibles.</strong>MetaBet no devolvió líneas para este jugador y ubicación.</div></div>}<div className="legend"><span style={{ "--c": "#ef6b6b" } as React.CSSProperties}>Línea</span><span style={{ "--c": "#f3c969" } as React.CSSProperties}>Prob. implícita</span></div></section><section className="panel"><div className="panel-head"><div><div className="eyebrow">Current board</div><div className="panel-title">Props disponibles</div></div><span className="pill blue">{currentBoard.length} mercados · {new Set(currentBoard.map((market) => market.provider)).size} proveedores</span></div><div className="table-wrap"><table className="data-table" style={{ minWidth: 500 }}><thead><tr><th>Operador / mercado</th><th>Side</th><th>Línea</th><th>Momio</th></tr></thead><tbody>{currentBoard.map((market, index) => <tr key={`${market.provider}-${market.market}-${market.side}-${market.capturedAt}-${index}`}><td><strong>{market.provider}</strong><div className="player-meta">{market.market}</div></td><td><span className={`pill ${market.side === "over" ? "green" : "red"}`}>{market.side}</span></td><td><strong>{market.line ?? "—"}</strong></td><td>{market.american > 0 ? `+${market.american}` : market.american} <span className="player-meta">{market.implied}%</span></td></tr>)}</tbody></table></div></section></div>
    <section><div className="eyebrow" style={{ marginTop: 22 }}>Sportsbook movement distributions</div><div className="histogram-grid">{sportsbookHistograms.map(([label, values, binSize, color]) => <HistogramPanel key={label} label={label} values={values} binSize={binSize} color={color} />)}</div></section>
    <section className="panel" style={{ marginTop: 16 }}><div className="panel-head"><div><div className="eyebrow">Change ledger</div><div className="panel-title">Fechas exactas de movimiento</div><div className="panel-note">Cada fila proviene de una comparación entre snapshots consecutivos.</div></div><span className="pill amber">Descriptivo</span></div>{changeLedger.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th>Fecha y hora local</th><th>Fuente</th><th>Cambio real</th><th>Mercado</th><th>Lectura</th></tr></thead><tbody>{changeLedger.map((event) => <tr key={`${event!.source}-${event!.capturedAt}-${event!.detail}`}><td className="player-meta">{new Date(event!.capturedAt).toLocaleString("es-MX")}</td><td><span className={`pill ${event!.source === "Fantasy" ? "green" : "red"}`}>{event!.source}</span></td><td>{event!.detail}</td><td>{event!.market}</td><td className="neutral">{event!.reading}</td></tr>)}</tbody></table></div> : <div className="empty"><div><strong>Sin cambios todavía.</strong>Se necesitan al menos dos snapshots con valores distintos.</div></div>}</section>
  </div>;
}

function HistogramPanel({ label, values, binSize, color }: { label: string; values: number[]; binSize: number; color: string }) { const data = toHistogram(values, binSize); return <section className="panel"><div className="panel-head"><div><div className="eyebrow">Histogram</div><div className="panel-title">{label}</div></div><span className="pill blue">{values.length} deltas</span></div>{data.length ? <div className="chart-wrap"><MovementBars data={data} color={color} /></div> : <div className="empty" style={{ minHeight: 150 }}><div><strong>Sin cambios todavía.</strong>Se necesitan al menos dos snapshots.</div></div>}</section>; }
function DetailMetric({ label, value, change, accent }: { label: string; value: string | number; change: number; accent: string }) { return <div className="panel detail-metric" style={{ "--accent": accent } as React.CSSProperties}><div className="eyebrow">{label}</div><div className="value">{value}</div><div className={`trend ${change <= 0 ? "positive" : "negative"}`}>{change > 0 ? "+" : ""}{change} vs prev.</div></div>; }
