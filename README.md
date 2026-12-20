# Teteo: juego de tragos para adultos (+18) 🇩🇴

Juego de fiesta para 2 o más personas, con jerga dominicana. Dos formas de jugar:
**Fiesta** (verdades, retos, yo nunca, votaciones, duelos, reglas y confesionario, todo mezclado)
y **Parejas** (solo cartas para parejas).

| Carpeta | Qué hay |
|---|---|
| `app/` | La app web (PWA): Vite + React + TypeScript. El modo de un celular funciona sin internet una vez abierta. |
| `app/src/sala/` | Modo sala: lógica del anfitrión, cifrado, canal de Supabase Realtime. |
| `content/` | Banco de cartas (`cartas.csv`), penitencias y reglas de los modos. |
| `docs/` | Investigación, guía de estilo de las cartas y reglas del juego. |
| `scripts/` | Validador del banco de cartas. |
| `tools/revisor/` | Página para revisar y marcar cartas desde el celular. |

**Jugar:** https://teteo-nu.vercel.app (solo +18)

## Desarrollo

```bash
cd app
npm install
npm run dev        # servidor local
npm test           # pruebas del motor del juego
npm run build      # valida las cartas, revisa tipos y genera dist/
```

Publicar en Vercel (proyecto `teteo`, equipo `azafary`), desde la raíz del repo:

```bash
npx vercel deploy --prod --scope azafary
```

La configuración de la compilación está en `vercel.json`. El modo sala usa el proyecto `teteo` de
Supabase (solo su canal en tiempo real; la URL y la llave publicable están en `app/src/sala/config.ts`).

## Estado
- [x] Banco de 788 cartas + 20 penitencias (558 retos: 522 con otros jugadores; 50 de parejas)
- [x] Hombre o mujer por jugador: las cartas de besos, contacto y sexo solo juntan a hombre con mujer o a mujer con mujer
- [x] Menos repeticiones: tipos de carta balanceados y memoria entre partidas (16 jugadores, varias partidas sin repetir)
- [x] Modo un celular ("pásalo"): Fiesta y Parejas, asientos (derecha/izquierda/frente), límites secretos, comodines, penitencias, confesionario
- [x] Modo sala: cada uno con su celular (Supabase Realtime), jugadores sin celular, votos secretos cifrados
- [x] Preguntas propias: hasta 3 por jugador, anónimas, en sala (cifradas) y en el modo de un celular
- [x] Verificación de edad con cédula o pasaporte (lee la MRZ con la cámara, dentro del celular) — prototipo opcional
- [x] Créditos del creador con Instagram y WhatsApp (la sección de transferencia está lista pero apagada)
- [x] Publicado en Vercel: https://teteo-nu.vercel.app
- [ ] Dominio propio (opcional)

Documentos: [investigación](docs/00-investigacion.md) · [guía de estilo](docs/01-guia-de-estilo.md) · [reglas](docs/02-reglas-del-juego.md) · [verificación de edad y monetización](docs/03-verificacion-de-edad-y-monetizacion.md)
