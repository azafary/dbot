// Valida content/cartas.csv y content/penitencias.csv y genera content/cartas.json para la app.
// Uso: node scripts/build-cartas.mjs
import { readFileSync, writeFileSync } from "node:fs";

const raiz = new URL("../content/", import.meta.url);
const modos = JSON.parse(readFileSync(new URL("modos.json", raiz), "utf8"));

// CSV sencillo con soporte de comillas dobles (formato estándar de Google Sheets/Excel).
function leerCSV(texto) {
  const filas = [];
  let fila = [], campo = "", enComillas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (enComillas) {
      if (c === '"' && texto[i + 1] === '"') { campo += '"'; i++; }
      else if (c === '"') enComillas = false;
      else campo += c;
    } else if (c === '"') enComillas = true;
    else if (c === ",") { fila.push(campo); campo = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && texto[i + 1] === "\n") i++;
      fila.push(campo); filas.push(fila); fila = []; campo = "";
    } else campo += c;
  }
  if (campo || fila.length) { fila.push(campo); filas.push(fila); }
  const [cabecera, ...resto] = filas.filter((f) => f.some((v) => v.trim()));
  return resto.map((f) => Object.fromEntries(cabecera.map((k, i) => [k.trim(), (f[i] ?? "").trim()])));
}

const errores = [];
const err = (id, msg) => errores.push(`${id}: ${msg}`);
const VARIABLES = new Set(["jugador", "otro", "otro2", "pareja", "derecha", "izquierda", "frente"]);
const ETIQUETAS = new Set(Object.keys(modos.etiquetas));
const REQUISITOS = new Set(["", ...Object.keys(modos.requisitos)]);

const filas = leerCSV(readFileSync(new URL("cartas.csv", raiz), "utf8"));
const ids = new Set(), textos = new Map();
const cartas = filas.map((f) => {
  const c = {
    id: f.id, modo: f.modo, nivel: Number(f.nivel), texto: f.texto,
    tragos: Number(f.tragos), requiere: f.requiere || null,
    etiquetas: f.etiquetas ? f.etiquetas.split(/\s+/) : [],
    rondas: f.rondas ? Number(f.rondas) : null,
  };
  if (!c.id) err("(sin id)", "falta el id");
  if (ids.has(c.id)) err(c.id, "id repetido");
  ids.add(c.id);
  if (!modos.modos[c.modo]) err(c.id, `modo desconocido "${c.modo}"`);
  if (![1, 2, 3, 4].includes(c.nivel)) err(c.id, `nivel inválido "${f.nivel}"`);
  if (!c.texto) err(c.id, "texto vacío");
  if (!(c.tragos >= 1 && c.tragos <= 3)) err(c.id, `tragos fuera de 1-3 (${f.tragos})`);
  if (!REQUISITOS.has(f.requiere)) err(c.id, `requiere desconocido "${f.requiere}"`);
  for (const e of c.etiquetas) if (!ETIQUETAS.has(e)) err(c.id, `etiqueta desconocida "${e}"`);
  for (const [, v] of c.texto.matchAll(/\{(\w+)\}/g)) if (!VARIABLES.has(v)) err(c.id, `variable desconocida {${v}}`);
  if (c.texto.includes("{pareja}") && c.requiere !== "pareja") err(c.id, "usa {pareja} pero no requiere pareja");
  if (c.modo === "regla" && !c.rondas) err(c.id, "las reglas necesitan rondas");
  if (c.texto.includes("{otro2}") && !c.texto.includes("{otro}")) err(c.id, "usa {otro2} sin {otro}");
  if (c.texto.includes("{otro2}") && c.requiere !== "3+") err(c.id, "usa {otro2} pero no requiere 3+");
  if (c.modo === "pareja" && c.requiere !== "pareja") err(c.id, "las cartas de pareja requieren pareja");
  if (c.texto.split(/\s+/).length > 30) err(c.id, `muy larga (${c.texto.split(/\s+/).length} palabras, máx. 30)`);
  const clave = c.texto.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  if (textos.has(clave)) err(c.id, `texto repetido de ${textos.get(clave)}`);
  textos.set(clave, c.id);
  return c;
});

const penitencias = leerCSV(readFileSync(new URL("penitencias.csv", raiz), "utf8")).map((f) => ({
  id: f.id, texto: f.texto, etiquetas: f.etiquetas ? f.etiquetas.split(/\s+/) : [],
}));

if (errores.length) {
  console.error(`❌ ${errores.length} error(es):\n` + errores.map((e) => "  - " + e).join("\n"));
  process.exit(1);
}

writeFileSync(new URL("cartas.json", raiz), JSON.stringify({ version: 1, cartas, penitencias }, null, 2) + "\n");

// Resumen por modo y nivel
const tabla = {};
for (const c of cartas) (tabla[c.modo] ??= [0, 0, 0, 0])[c.nivel - 1]++;
console.log(`✅ ${cartas.length} cartas y ${penitencias.length} penitencias válidas → content/cartas.json\n`);
console.log("modo".padEnd(15) + "🧊  🌶️  🔥  😈  total");
for (const [m, n] of Object.entries(tabla)) console.log(m.padEnd(15) + n.map((x) => String(x).padEnd(4)).join("") + n.reduce((a, b) => a + b));
const porNivel = [1, 2, 3, 4].map((n) => cartas.filter((c) => c.nivel === n).length);
console.log("total".padEnd(15) + porNivel.map((x) => String(x).padEnd(4)).join("") + cartas.length);
