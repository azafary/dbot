// Guardado local de la sala. `?perfil=x` en la URL separa los datos (para probar varios
// "celulares" en el mismo navegador).
const PERFIL = new URLSearchParams(location.search).get("perfil") ?? "";

export function leer<T>(clave: string): T | null {
  try { return JSON.parse(localStorage.getItem(PERFIL + clave) || "null") as T | null; } catch { return null; }
}
export function guardar(clave: string, valor: unknown): void {
  try { localStorage.setItem(PERFIL + clave, JSON.stringify(valor)); } catch { /* sin almacenamiento */ }
}
export function borrar(clave: string): void {
  try { localStorage.removeItem(PERFIL + clave); } catch { /* sin almacenamiento */ }
}

/** Identificador de este celular, el mismo cada vez que se abre la app. */
export function miDispositivo(): string {
  let id = leer<string>("teteo-dispositivo");
  if (!id) {
    id = globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36);
    guardar("teteo-dispositivo", id);
  }
  return id;
}
