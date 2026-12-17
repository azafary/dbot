import banco from "../../content/cartas.json";
import config from "../../content/modos.json";
import type { Carta, Etiqueta, Modo, Penitencia } from "./tipos";

export const CARTAS = banco.cartas as Carta[];
export const PENITENCIAS = banco.penitencias as Penitencia[];

export interface InfoModo { nombre: string; emoji: string; min_jugadores: number; regla: string }
export const MODOS = config.modos as Record<Modo, InfoModo>;
export const NIVELES = config.niveles as { nivel: number; nombre: string; emoji: string; descripcion: string }[];
export const ETIQUETAS = config.etiquetas as Record<Etiqueta, string>;
export const LISTA_MODOS = Object.keys(MODOS) as Modo[];
