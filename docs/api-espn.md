# ESPN Fantasy

El conector usa `kona_player_info` para la temporada configurada y el filtro JSON de ADP/rank requerido por ESPN. Normaliza ADP, salario, ownership y rank a siete métricas y conserva la respuesta completa en `espn_snapshots`. Las observaciones llevan snapshot, jugador, métrica y timestamp; no se actualizan in place.
