import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

export function Shell({ children, active, title }: { children: React.ReactNode; active?: string; title: string }) {
  return <div className="app-shell"><Sidebar active={active}/><main className="main"><Topbar title={title}/>{children}</main></div>;
}
