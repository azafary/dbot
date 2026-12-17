import { useEffect, useRef, useState } from "react";
import { AJUSTES_INICIALES } from "./engine";
import type { Ajustes, Jugador, Partida } from "./tipos";

export type Pantalla = "edad" | "inicio" | "jugadores" | "limites" | "ajustes" | "juego" | "final";

export interface Estado {
  pantalla: Pantalla;
  mayorDeEdad: boolean;
  jugadores: Jugador[];
  ajustes: Ajustes;
  partida: Partida | null;
}

const CLAVE = "teteo-v1";
const INICIAL: Estado = { pantalla: "edad", mayorDeEdad: false, jugadores: [], ajustes: AJUSTES_INICIALES, partida: null };

declare global {
  interface Window {
    claude?: { hot?: { data?: unknown; snapshot?: (f: () => unknown) => void } };
  }
}

function cargar(): Estado {
  const hot = window.claude?.hot?.data as Estado | undefined;
  if (hot?.pantalla) return { ...INICIAL, ...hot };
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE) || "null");
    if (guardado) {
      const e: Estado = { ...INICIAL, ...guardado, ajustes: { ...AJUSTES_INICIALES, ...guardado.ajustes } };
      // Al volver a abrir la app se empieza en el inicio (o en la edad), nunca a mitad de un paso.
      e.pantalla = e.mayorDeEdad ? "inicio" : "edad";
      return e;
    }
  } catch { /* sin almacenamiento: se empieza de cero */ }
  return INICIAL;
}

/** Estado de toda la app, guardado en el teléfono para que una recarga no borre la partida. */
export function useEstado() {
  const [estado, setEstado] = useState<Estado>(cargar);
  useEffect(() => {
    try { localStorage.setItem(CLAVE, JSON.stringify(estado)); } catch { /* sin almacenamiento */ }
  }, [estado]);
  const ultimo = useRef(estado);
  ultimo.current = estado;
  useEffect(() => { window.claude?.hot?.snapshot?.(() => ultimo.current); }, []);
  return [estado, setEstado] as const;
}

export function nuevoId(): string {
  return globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2, 10);
}
