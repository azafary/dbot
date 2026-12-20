// Actualizaciones de la app instalada (PWA). El service worker guarda la app para que funcione sin
// conexión; sin esto, el celular seguía mostrando la versión vieja hasta cerrarla dos veces.

const MARCA = "teteo-actualizando";
const escuchas = new Set<() => void>();
let nueva = false;

/** ¿Ya bajó una versión nueva que todavía no se está mostrando? */
export const hayVersionNueva = () => nueva;

export function alHaberVersionNueva(f: () => void): () => void {
  escuchas.add(f);
  return () => { escuchas.delete(f); };
}

/** Recarga para mostrar la versión nueva, sin perder la pantalla en la que se estaba. */
export function actualizarAhora(): void {
  try { sessionStorage.setItem(MARCA, "1"); } catch { /* sin sessionStorage: vuelve al inicio */ }
  location.reload();
}

/** true una sola vez, justo después de recargar por una actualización. */
export function veniaDeActualizar(): boolean {
  try {
    const v = sessionStorage.getItem(MARCA) === "1";
    sessionStorage.removeItem(MARCA);
    return v;
  } catch { return false; }
}

export function registrarServiceWorker(): void {
  const sw = navigator.serviceWorker;
  if (!sw) return;
  // La primera instalación también cambia el controlador: en ese caso no hay nada viejo que reemplazar.
  const habiaVersion = !!sw.controller;
  sw.addEventListener("controllerchange", () => {
    if (!habiaVersion || nueva) return;
    nueva = true;
    for (const f of escuchas) f();
  });
  sw.register("./sw.js", { scope: "./" }).then((reg) => {
    // Las apps instaladas casi nunca se cierran del todo: se busca versión nueva cada vez que vuelven a la pantalla.
    const revisar = () => { reg.update().catch(() => {}); };
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") revisar(); });
    setInterval(revisar, 30 * 60 * 1000);
  }).catch(() => {});
}
