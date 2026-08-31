# Linking de jugadores

El modelo separa jugador canónico de IDs de ESPN/MetaBet. Para el vínculo de producción, normaliza nombre, equipo y posición; usa coincidencia compuesta con score de confianza. Los estados son `confirmed`, `automatic`, `pending_review` y `rejected`. Un vínculo confirmado no se modifica automáticamente; los cambios manuales deben registrar actor y timestamp mediante una tabla de auditoría en la siguiente iteración.
