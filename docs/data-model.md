# Modelo de datos

La migración `0001_initial.sql` crea perfiles, jugadores canónicos, IDs por fuente, seguimiento por usuario, snapshots ESPN/MetaBet, observaciones Fantasy/mercado, ejecuciones del worker y reglas de alertas. Los índices cubren consultas por jugador, métrica, operador, mercado y tiempo. La unicidad de snapshots y observaciones permite reejecución idempotente.
