# Gridiron Pulse

Terminal privada para monitorear movimiento de NFL Fantasy y props deportivos. La interfaz toma como referencia el proyecto de Stitch `NFL Player Market Tracker` y funciona en modo demo inmediatamente; con Supabase y las variables de entorno pasa a persistencia live.

## Arranque local

```bash
npm install
cp .env.example .env.local
npm run dev
```

Abre `http://localhost:3000`. Sin configuración externa se muestra un dataset demo con Jahmyr Gibbs, Ja'Marr Chase, Lamar Jackson y un match pendiente.

## Producción y Vercel

1. Crea un proyecto en Supabase.
2. Ejecuta `supabase/migrations/0001_initial.sql` en el SQL editor.
3. En Vercel, importa este proyecto y configura estas variables en **Settings → Environment Variables**:
   - `NEXT_PUBLIC_SUPABASE_URL`: `https://<project-ref>.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: publishable key de Supabase (la que puede usar el navegador).
   - `SUPABASE_SECRET_KEY`: secret key de Supabase (solo servidor; nunca `NEXT_PUBLIC_`).
   - `METABET_API_KEY`: clave privada de MetaBet (solo servidor).
   - `METABET_LOCATION`: ubicación autorizada por tu cuenta, por ejemplo `MD`.
   - `METABET_LEAGUE_CODE`: `FBP`.
   - `METABET_ODDS_LOOKAHEAD_DAYS`: `14` para capturar líneas de los próximos partidos sin consultar el calendario completo.
   - `ESPN_SEASON`: temporada a importar, por ejemplo `2026`.
   - `CRON_SECRET`: secreto aleatorio para proteger los endpoints de sincronización.
   - `DATA_MODE`: `live`.
4. Despliega con el comando de build `npm run build`. `vercel.json` registra los cron jobs de ESPN, odds y catálogo MetaBet.
5. Después del primer deploy, ejecuta una vez `POST /api/bootstrap` con `Authorization: Bearer <CRON_SECRET>` para crear el catálogo, vínculos y snapshot inicial.

La clave de MetaBet solo se lee en `lib/metabet.ts` desde el servidor/worker. Nunca se envía al cliente, se almacena en snapshots ni se escribe en logs.

## Worker y cron

El polling no corre en el navegador:

```bash
npm run worker -- espn
npm run worker -- bootstrap
npm run worker -- metabet-catalog
npm run worker -- metabet-odds
```

Programa los jobs con Vercel Cron o un scheduler externo autenticado. La configuración incluida ejecuta ESPN y odds cada 15 minutos, y el catálogo MetaBet una vez al día: suficiente para registrar cambios sin golpear el límite de solicitudes. Odds consulta un solo calendario y como máximo 8 partidos por ciclo, con horizonte configurable de 14 días. El worker usa cache, backoff exponencial, jitter, timeouts y snapshots append-only. Los endpoints HTTP de sync aceptan `x-cron-secret` o `Authorization: Bearer <CRON_SECRET>`.

## Uso de la aplicación

- `/`: landing y acceso.
- `/login`: pantalla de autenticación; al conectar Supabase Auth se reemplaza el submit demo por sign-up/sign-in/reset.
- `/dashboard`: cambios recientes, ingestion health, evolución Fantasy e histograma.
- `/players`: explorador por nombre, equipo, posición, IDs y estado de vínculo.
- `/players/{canonical_player_id}`: detalle con métricas, step-line de mercados, tabla por operador, histogramas y comparación temporal.
- `/admin`: control operativo y revisión de vínculos.

## Datos y límites

Los snapshots nunca se sobrescriben. Los IDs de ESPN y MetaBet viven en `player_source_ids`, con confianza, estado e historial de vínculo. El explorador pagina Supabase para no perder jugadores después de las primeras 1,000 filas. Los mercados se separan por operador, partido, mercado y lado. Las probabilidades implícitas incluyen margen de la casa y no son predicciones. Las comparaciones entre Fantasy y sportsbook son descriptivas, no causales.

La disponibilidad y frecuencia de MetaBet depende de ubicación, operador, cambios del endpoint y límites de la API. El worker evita repetir recursos durante el cache observado y trata 401/403 como errores no reintentables, 429 y 5xx con backoff. Los históricos se construyen con snapshots propios; no se fabrican datos faltantes.

## Verificación

```bash
npm test
npm run build
```

El escaneo de integraciones restringidas debe devolver cero resultados. Las respuestas externas reales deben probarse con fixtures antes de habilitar jobs de producción.
