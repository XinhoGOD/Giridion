"use client";

import { useState } from "react";
import { getSupabaseBrowser } from "@/lib/supabase-browser";

export function TrackAllButton() { const [state,setState]=useState<"idle"|"loading"|"done"|"error">("idle"); async function track(){setState("loading"); const supabase=getSupabaseBrowser(); if(!supabase){setState("done");return;} const {data}=await supabase.auth.getSession(); const token=data.session?.access_token; if(!token){setState("error");return;} const response=await fetch("/api/tracked/all",{method:"POST",headers:{Authorization:`Bearer ${token}`}}); setState(response.ok?"done":"error");} return <button className="button primary" onClick={track}>{state === "loading" ? "Rastreando…" : state === "done" ? "✓ Todos rastreados" : state === "error" ? "Reintentar rastreo" : "＋ Rastrear todos"}</button>; }
