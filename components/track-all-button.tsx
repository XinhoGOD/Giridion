"use client";

import { useState } from "react";
import { getSupabaseBrowser } from "@/lib/supabase-browser";

export function TrackAllButton({ onComplete }: { onComplete?: () => void }) { const [state,setState]=useState<"idle"|"loading"|"done"|"error">("idle"); async function track(){setState("loading"); const supabase=getSupabaseBrowser(); if(!supabase){setState("error");return;} const {data}=await supabase.auth.getSession(); const token=data.session?.access_token; if(!token){setState("error");return;} const response=await fetch("/api/tracked/all",{method:"POST",headers:{Authorization:`Bearer ${token}`}}); if(response.ok) onComplete?.(); setState(response.ok?"done":"error");} return <button className="button primary" onClick={track} disabled={state === "loading"}>{state === "loading" ? "Rastreando…" : state === "done" ? "✓ Todos rastreados" : state === "error" ? "Reintentar rastreo" : "＋ Rastrear todos"}</button>; }
