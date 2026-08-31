"use client";

import { useEffect, useState } from "react";

export function Topbar({ title }: { title: string }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const timer = window.setInterval(() => setNow(new Date()), 30_000); return () => window.clearInterval(timer); }, []);
  return <header className="topbar"><div className="topbar-title"><span className="topbar-pulse"/> <h1>{title}</h1></div><div className="topbar-meta"><span className="clock">{new Intl.DateTimeFormat("es-MX", { timeZoneName:"shortOffset", day:"2-digit", month:"short", hour:"2-digit", minute:"2-digit" }).format(now)}</span><span className="pill green"><span className="status-live-dot"/> LIVE</span><span className="avatar">AP</span></div></header>;
}
