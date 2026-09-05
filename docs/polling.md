# Polling

ESPN y odds: cada 30 minutos mediante GitHub Actions. Catálogo: diario. El scheduler externo llama a los endpoints protegidos, nunca al navegador. Se respeta el cache, se limita el ciclo de odds a 8 partidos y se aplican timeout y reintentos acotados. 401/403 se registran sin reintento agresivo; 429/5xx usan reintento limitado. Los `poll_runs` registran status, conteos y error sanitizado.
