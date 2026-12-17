# Investigación inicial: juego de tragos para adultos (+18)

> Fecha: 17 de diciembre de 2026 · Estado: borrador para refinar juntos

## 1. La idea en una línea

Un juego de fiesta **solo para adultos (+18)**, para **2 o más personas**, con verdades, retos,
preguntas y dinámicas muy picantes, morbosas, divertidas y personales (incluido el modo parejas).
**Cada carta se paga con tragos**: respondes o cumples, o tomas.

---

## 2. Hallazgos clave (cambian la estrategia)

### 2.1 Apple ya no acepta juegos de tragos en la App Store
En junio de 2026 Apple reescribió la regla **4.3(b) (Spam)** de su guía de revisión. El texto nuevo dice:

> "Other kinds of apps, such as **drinking games**, Kama Sutra, fart, and burp apps, are mediocre,
> low-quality, or low-effort and do not add value to the App Store. Repeated submissions of this
> kind may lead to removal from the Apple Developer Program."

Antes se aceptaban "si eran únicas y de calidad". Ahora no hay excepción, e insistir puede costar la
cuenta de desarrollador.

### 2.2 Google Play pone límites al contenido de alcohol
Su política de *Contenido inapropiado → Tabaco y alcohol* **no permite** "presentar de forma favorable
el consumo excesivo, los atracones o el beber como competencia" (*binge or competition drinking*).
Un juego cuyo núcleo es "quien pierde toma" queda en zona gris o roja.

### 2.3 Conclusión: **app web instalable (PWA)**, sin tiendas de apps
- Se abre con un **link** o un **QR**: nadie tiene que instalar nada para empezar a jugar en la fiesta.
- Se puede "Agregar a pantalla de inicio" en iPhone y Android, y se ve como una app.
- Sin comisión del 15–30 % de las tiendas si luego cobramos paquetes premium.
- Sin revisión de Apple/Google sobre el contenido picante.
- Otros desarrolladores de juegos de fiesta reportan que el link sin instalación funciona mejor
  para partidas espontáneas. Lo único que se pierde son las notificaciones push nativas, que aquí
  importan poco.

### 2.4 Lo que ya existe en el mercado (género, no copiamos a nadie)
Hay decenas de apps de "verdad o reto", "yo nunca" y "juegos para beber" en español. Casi todas:
- Usan **niveles de intensidad** (suave → extremo) y modos separados (fiesta / pareja / grupo).
- Dejan **crear preguntas propias**.
- Cobran **suscripciones semanales o anuales caras**, o meten anuncios para desbloquear los niveles picantes.
- Son **traducciones del inglés** o usan un español neutro sin sabor local.
- Son **pasa-el-celular**: un solo teléfono para todo el grupo.

**Oportunidades para diferenciarnos:**
1. **Modo sala**: cada jugador entra desde su propio celular con un código y recibe
   **preguntas secretas, votos anónimos y retos privados**. Esto casi no existe en el género y es lo
   que hace el juego realmente morboso ("¿quién votó por mí?").
2. **Lenguaje local**, con jerga y humor de verdad, no traducido.
3. **Personalización real**: el juego conoce a los jugadores (nombres, quién es pareja de quién,
   quién está soltero) y arma cartas dirigidas: *"Ana, ¿qué es lo que más te prende de Luis?"*.
4. **Pago justo**: un pago único por paquete en lugar de suscripción semanal.

---

## 3. Diseño preliminar del juego (para refinar)

### 3.1 Modos de juego
| Modo | Cómo funciona | Quién toma |
|---|---|---|
| **Verdad o Trago** | Pregunta personal muy directa | Si no responde, toma |
| **Reto o Trago** | Reto físico, social o atrevido | Si no lo cumple, toma |
| **Yo Nunca** | "Yo nunca he…" | Todos los que sí lo hicieron |
| **¿Quién es más probable?** | Votación (anónima en modo sala) | El más votado |
| **Confesionario** (modo sala) | Todos responden en secreto; se revelan las respuestas sin nombres | Quien adivine mal al autor |
| **Duelo** | Dos jugadores compiten (mirada, piropo, adivinanza…) | El que pierde |
| **Reglas** | Carta que dura X turnos ("prohibido decir *no*") | Quien rompa la regla |
| **Modo Parejas** | "¿Cuánto me conoces?": los dos responden por separado | Si no coinciden, ambos toman |

### 3.2 Niveles de intensidad
1. 🧊 **Coqueto**: para calentar motores.
2. 🌶️ **Picante**: preguntas incómodas y confesiones.
3. 🔥 **Caliente**: sexo, fantasías y exnovios.
4. 😈 **Sin filtro**: lo más morboso; solo si todos lo activan.

### 3.3 Reglas de juego seguras (que además hacen el juego mejor)
- **Verificación +18** al entrar.
- **Límites al inicio**: cada jugador marca los temas que no quiere ("nada de ex", "sin contacto
  físico"…), y el juego los respeta en silencio.
- **Comodín**: cada jugador puede saltar cartas un número limitado de veces.
- **Tragos medidos en sorbos (1 a 3)**, no "fondo blanco" por defecto. Mantiene la fiesta viva más
  tiempo y no presenta el beber en exceso como meta.
- **Modo sin alcohol / conductor designado**: el castigo cambia por un reto o una prenda.
- Recordatorio discreto de agua cada X rondas (opcional).

### 3.4 Estructura de cada carta (banco de contenido)
| Campo | Ejemplo |
|---|---|
| `id` | `VT-0123` |
| `modo` | verdad / reto / yo_nunca / mas_probable / duelo / regla / pareja / confesionario |
| `nivel` | 1–4 |
| `audiencia` | grupo / parejas / solteros / mixto |
| `requiere` | 2+ jugadores, pareja presente, etc. |
| `texto` | "{jugador}, ¿a quién de aquí besarías?" |
| `tragos` | 1–3 sorbos |
| `alternativa_sin_alcohol` | "Haz 10 sentadillas" |
| `etiquetas` | ex, fantasías, cuerpo, celos… (para respetar los límites) |

---

## 4. Conectores, skills y plugins

### 4.1 Lo que YA tienes y sí sirve
| Herramienta | Estado | Para qué la usamos |
|---|---|---|
| **GitHub** (repo `azafary/dbot`) | ✅ Listo | Código del juego, versiones |
| **Google Sheets** | ✅ Conectado | **Banco de cartas editable**: tú agregas o editas preguntas en una hoja y el juego las toma de ahí |
| **Google Drive** | ✅ Conectado | Guardar arte, logos y material |
| **Firecrawl** | ✅ Conectado | Investigación de mercado y competencia |
| **Canva** | ⚠️ Conectado pero **no activado en este chat** | Logo, portadas, posts para redes. Actívalo en la configuración de conectores |
| **Higgsfield AI** | ⚠️ Solo lectura | Para **generar** imágenes o video (arte de cartas, promos) hace falta el conector completo: https://higgsfield.ai/mcp?tab=claude |
| **Gamma** | ⚠️ Conexión incompleta | Opcional: presentación o pitch del juego |
| Skill **skill-creator** | ✅ Activa | Crear nuestra propia skill "generador de cartas" (ver 4.3) |
| Skill **xlsx** | ✅ Activa | Exportar e importar el banco de cartas |
| Skill **artifact-emulator** | ✅ Activa | Ver el juego como lo verás tú en el celular |
| Skill **docs** | ✅ Activa | Documento de diseño del juego (la "biblia") |
| Skill **adrian-saenz-video-negocio** | ✅ Activa | Adaptable más adelante para el video promo / reel |
| Navegador Chromium + Playwright | ✅ En el entorno | Probar el juego en tamaño de celular |

### 4.2 Lo que conviene agregar
| Conector / plugin | Prioridad | Para qué |
|---|---|---|
| **Supabase** (conector) | 🔴 Alta (fase 2) | Base de datos + **tiempo real** para el modo sala (código de sala, votos anónimos, preguntas secretas) |
| **Vercel** o **Netlify** (conector) | 🔴 Alta | Publicar la PWA con link propio y dominio |
| **frontend-design** (plugin de Anthropic) | 🟠 Media | Que la interfaz se vea premium y no de plantilla |
| **Design** (plugin de Anthropic) | 🟡 Opcional | Textos de interfaz (UX copy), accesibilidad, crítica de diseño |
| **Higgsfield completo** | 🟡 Opcional | Arte de cartas, fondos animados, videos promo |
| **Stripe** (conector) | ⚪ Fase 3 | Cobrar paquetes premium (pago único) |
| **ElevenLabs** | ⚪ Opcional | Voz que lee las cartas (el conector actual está orientado a agentes de voz) |

> **Importante:** para el MVP (versión jugable pasa-el-celular) **no hace falta ningún conector
> nuevo**. Se construye aquí, se prueba en el navegador y se publica. Supabase y Vercel entran cuando
> pasemos al modo sala y a un link público.

### 4.3 Skill propia que vamos a crear: `generador-de-cartas`
Con `skill-creator` armamos una skill que:
- Escriba cartas nuevas con **nuestra voz** (jerga, humor, nivel de morbo) y en el formato de la tabla 3.4.
- Las clasifique por modo, nivel y etiquetas.
- Evite repetidas y equilibre la cantidad por nivel y por modo.
- Las agregue directo a la hoja de Google Sheets.

---

## 5. Arquitectura técnica propuesta

```
PWA (Vite + React + TypeScript + Tailwind)
├── Modo pasa-el-celular  → 100 % offline, sin servidor (MVP)
├── Modo sala (fase 2)    → Supabase Realtime (salas con código de 4 letras)
├── Banco de cartas       → Google Sheets → JSON versionado en el repo
├── Hosting               → Vercel / Netlify (link + QR)
└── Pagos (fase 3)        → Stripe Checkout, paquetes de pago único
```

## 6. Hoja de ruta
1. **Fase 0, ahora**: definir nombre, país/jerga, tono y modos. Escribir las primeras ~200 cartas.
2. **Fase 1, MVP**: PWA pasa-el-celular con jugadores, niveles, límites, comodines y contador de tragos.
3. **Fase 2**: modo sala multi-celular con votos anónimos y confesionario (Supabase).
4. **Fase 3**: paquetes premium, arte generado, video promo, dominio propio.

## 7. Decisiones tomadas (17 dic 2026)
- [x] **País / jerga**: República Dominicana 🇩🇴 (ver `docs/01-guia-de-estilo.md`).
- [x] **Público**: se lanza al público, como juego para grupos de amigos.
- [x] **Plataforma**: web (PWA), con link y QR.
- [x] **Modo sala**: cada uno con su celular **y** jugadores sin celular agregados desde un
      dispositivo de la sala (ver `docs/02-reglas-del-juego.md`, sección 3.3).
- [x] **Primero las cartas**: 246 cartas + 20 penitencias en `content/`.
- [x] Claude trabaja con autonomía y el dueño solo confirma.

## 8. Decisiones pendientes
- [ ] **Nombre**. Nombre de trabajo: **Teteo**. Otras opciones: *Romo o Verdad*, *Bonche*, *Jumo*.
- [ ] ¿Nivel 4 "Sin filtro" gratis o como paquete premium?

---

### Fuentes
- MacRumors, *Apple Updates App Store Guidelines With Stricter Rules for Low-Quality Apps* (9 jun 2026): https://www.macrumors.com/2026/06/09/app-store-guidelines-low-quality-apps/
- Apple Developer News, *4.3: Added drinking game apps as a saturated category*: https://developer.apple.com/news/?id=dovxb62h
- Google Play Console Help, *Inappropriate Content → Tobacco and Alcohol*: https://support.google.com/googleplay/android-developer/answer/9878810?hl=en
- Indie Hackers, *PWA vs native app for a party game*: https://www.indiehackers.com/post/pwa-vs-native-app-for-a-party-game-what-6-months-of-data-say-about-retention-da126462bb
- DEV, *Real-time multiplayer browser game with Supabase + Next.js*: https://dev.to/iakabu/i-built-a-real-time-multiplayer-browser-game-with-supabase-nextjs-no-backend-server-required-h28
- Fichas de la App Store de apps del género (verdad o reto, yo nunca), consultadas para ver mecánicas y modelos de pago, p. ej. https://apps.apple.com/MX/app/id1066160712 y https://apps.apple.com/es/app/id1473100410
