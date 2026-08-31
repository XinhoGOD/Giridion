"use client";

import { useState } from "react";

type LiveObservation = { gameId:string; marketType:string; marketTitle:string; provider:string; side:string; line:number|null; americanPrice:number|null; decimalPrice:number|null; impliedProbability:number|null; cutoffAt:string|null; capturedAt:string };
function providerPreview(rows: LiveObservation[]) {
  const seen = new Set<string>();
  const preview: LiveObservation[] = [];
  for (const row of rows) {
    if (seen.has(row.provider)) continue;
    seen.add(row.provider);
    preview.push(row);
  }
  return preview;
}
export function LiveOdds({ playerId }: { playerId: string }) {
  const [rows, setRows] = useState<LiveObservation[]|null>(null); const [state,setState] = useState("idle");
  const visibleRows = rows ? providerPreview(rows) : [];
  async function refresh() { setState("loading"); try { const response=await fetch(`/api/metabet/odds?playerId=${encodeURIComponent(playerId)}`,{cache:"no-store"}); const body=await response.json(); if (!response.ok) throw new Error(body.error); setRows(body.observations); setState(body.cached ? "cached" : "live"); } catch { setState("error"); } }
  return <div style={{marginTop:17}}><button className="button" onClick={refresh}>{state === "loading" ? "Consultando MetaBet…" : "↻ Consultar líneas reales"}</button>{state === "error"&&<span className="panel-note" style={{marginLeft:10}}>No se pudo consultar MetaBet.</span>}{rows&&<div className="panel-note" style={{marginTop:10}}>{rows.length} observaciones reales · {visibleRows.length} proveedores visibles · {state === "cached" ? "cache 15s" : "respuesta live"}</div>}{rows?.length===0&&<div className="panel-note" style={{marginTop:10}}>MetaBet no devolvió mercados activos para este jugador y ubicación.</div>}{rows&&rows.length>0&&<div className="table-wrap" style={{marginTop:10}}><table className="data-table" style={{minWidth:560}}><thead><tr><th>Operador / mercado</th><th>Side</th><th>Línea</th><th>Momio</th></tr></thead><tbody>{visibleRows.map((row,index)=><tr key={`${row.provider}-${row.marketType}-${index}`}><td><strong>{row.provider}</strong><div className="player-meta">{row.marketTitle}</div></td><td><span className={`pill ${row.side === "over" ? "green" : "red"}`}>{row.side}</span></td><td>{row.line ?? "—"}</td><td>{row.americanPrice === null ? "—" : row.americanPrice > 0 ? `+${row.americanPrice}` : row.americanPrice}</td></tr>)}</tbody></table></div>}</div>;
}
