import { useEffect, useRef, useState } from "react";
import { veniaDeActualizar } from "./actualizar";
import { AJUSTES_INICIALES } from "./engine";
import { guardar, leer } from "./sala/almacen";
import type { Ajustes, Jugador, Partida, PreguntaPropia } from "./tipos";

export type Pantalla = "edad" | "inicio" | "jugadores" | "limites" | "juego" | "final" | "sala";

export interface Estado {
  pantalla: Pantalla;
  mayorDeEdad: boolean;
  jugadores: Jugador[];
  ajustes: Ajustes;
  partida: Partida | null;
  /** Preguntas propias de cada jugador (modo de un celular). */
  preguntas: Record<string, PreguntaPropia[]>;
  /** Fecha en que este celular verificó la edad con una cédula o pasaporte (nada más se guarda). */
  verificadoEn?: string | null;
  /** Cartas que ya salieron en partidas anteriores de este celular, para no repetirlas pronto. */
  historial?: string[];
}

const CLAVE = "teteo-v2";
const INICIAL: Estado = { pantalla: "edad", mayorDeEdad: false, jugadores: [], ajustes: AJUSTES_INICIALES, partida: null, preguntas: {} };

declare global {
  interface Window {
    claude?: { hot?: { data?: unknown; snapshot?: (f: () => unknown) => void } };
  }
}

function cargar(): Estado {
  const hot = window.claude?.hot?.data as Estado | undefined;
  if (hot?.pantalla) return { ...INICIAL, ...hot };
  {
    const guardado = leer<Estado>(CLAVE);
    if (guardado) {
      const e: Estado = { ...INICIAL, ...guardado, ajustes: { ...AJUSTES_INICIALES, ...guardado.ajustes } };
      // Al volver a abrir la app se empieza en el inicio (o en la edad), nunca a mitad de un paso.
      // Con un link de sala (?sala=XXXXX) se va directo a la sala.
      // Si se recargó solo para actualizar la app, se sigue en la misma pantalla.
      const seguir = veniaDeActualizar() && e.pantalla !== "edad";
      e.pantalla = !e.mayorDeEdad ? "edad" : seguir ? e.pantalla : linkDeSala() ? "sala" : "inicio";
      return e;
    }
  }
  return INICIAL;
}

/** Estado de toda la app, guardado en el teléfono para que una recarga no borre la partida. */
export function useEstado() {
  const [estado, setEstado] = useState<Estado>(cargar);
  useEffect(() => {
    guardar(CLAVE, estado);
  }, [estado]);
  const ultimo = useRef(estado);
  ultimo.current = estado;
  useEffect(() => { window.claude?.hot?.snapshot?.(() => ultimo.current); }, []);
  return [estado, setEstado] as const;
}

export function linkDeSala(): boolean {
  return new URLSearchParams(location.search).has("sala");
}

export function nuevoId(): string {
  return globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2, 10);
}
