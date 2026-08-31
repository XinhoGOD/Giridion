"use client";

import Link from "next/link";
import { Activity, ArrowDownRight, ArrowUpRight, ExternalLink, Radio, Sparkles, X } from "lucide-react";
import type { Player } from "@/lib/types";

function deltaLabel(value: number) { return `${value > 0 ? "+" : ""}${Number(value.toFixed(2))}`; }

export function PlayerQuickView({ player, onClose }: { player: Player; onClose: () => void }) {
  const last = player.fantasy.history.at(-1);
  const previous = player.fantasy.history.at(-2);
  const adpDelta = previous && last ? last.adp - previous.adp : player.fantasy.adpChange;
  const lastMarket = player.markets.at(-1); const previousMarket = player.markets.at(-2);
  const marketDelta = lastMarket?.line !== null && lastMarket?.line !== undefined && previousMarket?.line !== null && previousMarket?.line !== undefined ? lastMarket.line - previousMarket.line : 0;
  const bothSides = Boolean(previous && player.markets.length > 1 && (adpDelta !== 0 || marketDelta !== 0));
  const visibleMarkets = [...player.markets].filter((market) => market.line !== null).slice(-3).reverse();
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="quick-view" role="dialog" aria-modal="true" aria-label={`Ficha de ${player.fullName}`}>
      <div className="quick-view-top"><div className="eyebrow"><Radio size={13}/> LIVE PLAYER CARD</div><button className="icon-button" onClick={onClose} aria-label="Cerrar ficha"><X size={18}/></button></div>
      <div className="quick-player"><span className="player-avatar large">{player.teamAbbr.slice(0, 3)}</span><div><div className="eyebrow">{player.position} · {player.team}</div><h2>{player.fullName}</h2><p>ESPN {player.espnId || "—"} · MetaBet {player.metabetId || "Sin vínculo"}</p></div><span className={`pill ${bothSides ? "green" : "blue"}`}>{bothSides ? "Cambio en ambos" : "Rastreo activo"}</span></div>
      <div className="quick-stats"><div><span>ADP</span><strong>{player.fantasy.adp || "—"}</strong><small className={adpDelta <= 0 ? "positive" : "negative"}>{adpDelta ? deltaLabel(adpDelta) : "Sin delta"}</small></div><div><span>Rank</span><strong>{player.fantasy.rank || "—"}</strong><small>{player.fantasy.rostered ? `${player.fantasy.rostered}% rostered` : "Sin dato"}</small></div><div><span>Props</span><strong>{player.markets.length || "—"}</strong><small>{marketDelta ? `${deltaLabel(marketDelta)} última línea` : player.markets.length ? "Líneas vigentes" : "Esperando odds"}</small></div></div>
      <div className="quick-columns"><div className="quick-section"><div className="section-kicker"><Sparkles size={14}/> Fantasy market</div><div className="quick-line"><span>Último ADP</span><strong>{player.fantasy.adp || "—"}</strong></div><div className="quick-line"><span>Salario promedio</span><strong>{player.fantasy.salary ? `$${player.fantasy.salary}` : "—"}</strong></div><div className="quick-line"><span>Snapshots</span><strong>{player.fantasy.history.length}</strong></div></div><div className="quick-section"><div className="section-kicker"><Activity size={14}/> Sportsbook props</div>{visibleMarkets.map((market, index) => <div className="quick-line" key={`${market.provider}-${market.capturedAt}-${index}`}><span>{market.provider} · {market.market}</span><strong>{market.line ?? "—"} <small>{market.american > 0 ? `+${market.american}` : market.american}</small></strong></div>)}{!visibleMarkets.length && <p className="empty-inline">No hay una prop con línea vigente para este jugador.</p>}</div></div>
      <div className="quick-actions"><button className="button" onClick={onClose}>Seguir explorando</button><Link className="button primary" href={`/players/${player.id}`}>Abrir análisis completo <ExternalLink size={14}/></Link></div>
    </section>
  </div>;
}
