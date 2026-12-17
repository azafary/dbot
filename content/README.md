# Banco de cartas

| Archivo | Qué es |
|---|---|
| `cartas.csv` | **Fuente principal** de las cartas. Se puede abrir y editar en Google Sheets o Excel. |
| `penitencias.csv` | Castigos para quien no toma alcohol. |
| `modos.json` | Nombres, emojis y reglas de cada modo y nivel, y la lista de etiquetas válidas. |
| `cartas.json` | **Generado**: lo que usa la app. No se edita a mano. |

Después de editar los CSV:

```bash
node scripts/build-cartas.mjs
```

El script revisa que no haya ids repetidos, niveles o etiquetas inválidas, variables mal escritas,
textos repetidos ni cartas demasiado largas, y vuelve a generar `cartas.json`.

Columnas de `cartas.csv`: `id, modo, nivel, texto, tragos, requiere, etiquetas, rondas`.
La voz, el glosario y las reglas de escritura están en `docs/01-guia-de-estilo.md`.
