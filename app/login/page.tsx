import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export default function Login() { return <main className="auth-shell"><section className="auth-card"><Link href="/" className="brand"><span className="brand-mark">G</span><span className="brand-copy"><span className="brand-title">Gridiron Pulse</span><span className="brand-subtitle">NFL MARKET INTELLIGENCE</span></span></Link><h1>Bienvenido de vuelta.</h1><p>Accede a tu terminal privada de señales Fantasy y sportsbook.</p><AuthForm/><div className="demo-note">Sin variables públicas de Supabase se habilita modo demo. Con Supabase configurado, este formulario usa Auth real para registro, login y recuperación.</div></section></main>; }
