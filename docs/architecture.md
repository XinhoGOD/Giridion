# Arquitectura

Next.js App Router sirve la UI y endpoints mínimos. Los conectores protegidos viven en `lib/espn.ts` y `lib/metabet.ts`; el worker separado en `worker/poll.ts` es el único componente que consulta APIs externas de forma periódica. Supabase PostgreSQL guarda entidades canónicas, IDs de origen, snapshots y observaciones append-only. RLS protege seguimiento y reglas por usuario; los datos canónicos/observaciones compartidas son de lectura.

`DATA_MODE=demo` hace que la interfaz sea ejecutable sin credenciales. `DATA_MODE=live` consulta Supabase para el dashboard y deja el proceso de ingesta al worker.
