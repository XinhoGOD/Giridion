import Link from "next/link";

export function Sidebar({ active = "dashboard" }: { active?: string }) {
  const links: Array<[string, string, string, "/dashboard" | "/players" | "/admin"]> = [
    ["dashboard", "⌂", "Dashboard", "/dashboard"],
    ["players", "◎", "Jugadores", "/players"],
    ["markets", "⌁", "Mercados", "/players"],
    ["admin", "⚙", "Administración", "/admin"],
  ];
  return <aside className="sidebar">
    <Link href="/dashboard" className="brand"><span className="brand-mark">G</span><span className="brand-copy"><span className="brand-title">Gridiron Pulse</span><span className="brand-subtitle">NFL MARKET INTELLIGENCE</span></span></Link>
    <div className="nav-label">Workspace</div>
    <nav className="nav">{links.map(([key, icon, label, href]) => <Link key={key} className={active === key ? "active" : ""} href={href}><span className="nav-icon">{icon}</span><span>{label}</span></Link>)}</nav>
    <div className="sidebar-footer"><span className="system-dot"/><span className="copy" style={{fontSize:12}}>Sistema operativo</span></div>
  </aside>;
}
