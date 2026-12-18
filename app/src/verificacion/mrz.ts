// Lectura de la zona MRZ (las líneas de letras y <<< de abajo del reverso de la cédula o del pasaporte).
// Estándar ICAO 9303: TD1 (cédulas, 3 líneas de 30) y TD3 (pasaportes, 2 líneas de 44).
// Solo nos interesa la fecha de nacimiento; los dígitos de control evitan aceptar lecturas malas.

export interface Fecha { anio: number; mes: number; dia: number }

export interface LecturaMRZ {
  formato: "TD1" | "TD3";
  pais: string;
  nacimiento: Fecha;
}

const valor = (c: string) => (c === "<" ? 0 : c >= "0" && c <= "9" ? c.charCodeAt(0) - 48 : c.charCodeAt(0) - 55);

/** Dígito de control ICAO: pesos 7, 3, 1 repetidos, suma módulo 10. */
export function digitoControl(s: string): number {
  const pesos = [7, 3, 1];
  let suma = 0;
  for (let i = 0; i < s.length; i++) suma += valor(s[i]) * pesos[i % 3];
  return suma % 10;
}

/** Confusiones típicas del OCR en campos que solo pueden ser números. */
const A_NUMERO: Record<string, string> = { O: "0", Q: "0", D: "0", U: "0", I: "1", L: "1", T: "7", Z: "2", S: "5", B: "8", G: "6" };
const comoNumero = (s: string) => s.replace(/[A-Z<]/g, (c) => A_NUMERO[c] ?? c);

/** Deja una línea solo con A-Z, 0-9 y <, arreglando lo que el OCR suele confundir. */
export function limpiarLinea(linea: string): string {
  return linea
    .toUpperCase()
    .replace(/[«‹(\[{]/g, "<")
    .replace(/\s+/g, "")
    .replace(/[^A-Z0-9<]/g, "");
}

function fechaValida(aammdd: string, hoy: Date): Fecha | null {
  if (!/^\d{6}$/.test(aammdd)) return null;
  const aa = +aammdd.slice(0, 2), mes = +aammdd.slice(2, 4), dia = +aammdd.slice(4, 6);
  if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return null;
  // El siglo no viene en la MRZ: si el año de dos cifras es mayor que el actual, es del siglo pasado.
  const anio = aa > hoy.getFullYear() % 100 ? 1900 + aa : 2000 + aa;
  return { anio, mes, dia };
}

const ok = (campo: string, control: string) => /^\d$/.test(control) && digitoControl(campo) === +control;

function leerTD1(l1: string, l2: string, hoy: Date): LecturaMRZ | null {
  if (l2.length < 30) return null;
  const nac = comoNumero(l2.slice(0, 6)), cNac = comoNumero(l2[6]);
  const vence = comoNumero(l2.slice(8, 14)), cVence = comoNumero(l2[14]);
  if (!ok(nac, cNac) || !ok(vence, cVence)) return null;
  const nacimiento = fechaValida(nac, hoy);
  if (!nacimiento || !fechaValida(vence, new Date(2200, 0, 1))) return null;
  // Dígito de control general (si la primera línea se leyó completa).
  if (l1.length >= 30) {
    const compuesto = l1.slice(5, 30) + nac + cNac + vence + cVence + l2.slice(18, 29);
    const cComp = comoNumero(l2[29]);
    if (/^\d$/.test(cComp) && digitoControl(compuesto) !== +cComp) return null;
  }
  return { formato: "TD1", pais: l2.slice(15, 18).replace(/</g, ""), nacimiento };
}

function leerTD3(l2: string, hoy: Date): LecturaMRZ | null {
  if (l2.length < 44) return null;
  const nac = comoNumero(l2.slice(13, 19)), cNac = comoNumero(l2[19]);
  const vence = comoNumero(l2.slice(21, 27)), cVence = comoNumero(l2[27]);
  if (!ok(nac, cNac) || !ok(vence, cVence)) return null;
  const nacimiento = fechaValida(nac, hoy);
  if (!nacimiento) return null;
  return { formato: "TD3", pais: l2.slice(10, 13).replace(/</g, ""), nacimiento };
}

/** Busca una MRZ válida en el texto que devolvió el OCR. */
export function buscarMRZ(texto: string, hoy: Date = new Date()): LecturaMRZ | null {
  const lineas = texto.split(/\r?\n/).map(limpiarLinea).filter((l) => l.length >= 25);
  for (let i = 0; i < lineas.length; i++) {
    const l = lineas[i];
    // TD1: la línea 2 tiene 30 caracteres; probamos también 29-31 por si el OCR comió o duplicó uno.
    if (l.length >= 28 && l.length <= 32 && i > 0) {
      for (const desfase of [0, 1, -1]) {
        const l2 = desfase >= 0 ? l.slice(desfase) : "<" + l;
        const r = leerTD1(lineas[i - 1], l2.padEnd(30, "<"), hoy);
        if (r) return r;
      }
    }
    if (l.length >= 42) {
      const r = leerTD3(l.padEnd(44, "<"), hoy);
      if (r) return r;
    }
  }
  return null;
}

/** Edad cumplida a la fecha `hoy`. */
export function edad(n: Fecha, hoy: Date = new Date()): number {
  let e = hoy.getFullYear() - n.anio;
  if (hoy.getMonth() + 1 < n.mes || (hoy.getMonth() + 1 === n.mes && hoy.getDate() < n.dia)) e--;
  return e;
}
