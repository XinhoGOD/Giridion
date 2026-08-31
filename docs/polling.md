# Polling

ESPN: 1–5 minutos. Calendario: 5 minutos. Catálogo: diario. Side odds: 30–60 segundos. El scheduler externo llama al worker, nunca al navegador. Se respeta el cache de 15 segundos, se añade jitter, hay timeout de 30 segundos y backoff con tope de 60 segundos. 401/403 se registran sin reintento agresivo; 429/5xx usan reintento limitado. Los `poll_runs` registran status, conteos y error sanitizado.
