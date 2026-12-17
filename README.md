# Teteo: juego de tragos para adultos (+18) 🇩🇴

Juego de fiesta para 2 o más personas: verdades, retos, "yo nunca", votaciones, duelos, reglas,
confesionario secreto y modo pareja, en 4 niveles de intensidad. Con jerga dominicana.

| Carpeta | Qué hay |
|---|---|
| `app/` | La app web (PWA): Vite + React + TypeScript. Funciona sin internet una vez abierta. |
| `content/` | Banco de cartas (`cartas.csv`), penitencias y reglas de los modos. |
| `docs/` | Investigación, guía de estilo de las cartas y reglas del juego. |
| `scripts/` | Validador del banco de cartas. |
| `tools/revisor/` | Página para revisar y marcar cartas desde el celular. |

## Desarrollo

```bash
cd app
npm install
npm run dev        # servidor local
npm test           # pruebas del motor del juego
npm run build      # valida las cartas, revisa tipos y genera dist/
```

## Estado
- [x] Banco de 247 cartas + 20 penitencias
- [x] Modo un celular ("pásalo"): jugadores, límites secretos, niveles, comodines, penitencias, confesionario
- [ ] Modo sala (cada uno con su celular + jugadores sin celular), con Supabase
- [ ] Publicar en la web con dominio propio (Vercel)

Documentos: [investigación](docs/00-investigacion.md) · [guía de estilo](docs/01-guia-de-estilo.md) · [reglas](docs/02-reglas-del-juego.md)
