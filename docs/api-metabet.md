# MetaBet

Se usan únicamente endpoints documentados para equipos NFL, índice flat, rosters y side odds. Los equipos se obtienen de `teams.json?leagueCode=FBP`; el índice filtra `type=p` y `sport=nfl`. `sideodds.json` se normaliza desde la forma real `results[].sideOdds[]`. `price1` y `price2` se representan como over/under cuando existe el par; se conserva el precio decimal original y su conversión americana.
