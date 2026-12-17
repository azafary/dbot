// Preguntas y retos que escriben los jugadores para su partida (modo sala y modo de un celular).
import { ETIQUETAS } from "./datos";
import type { Azar } from "./engine";
import type { Carta, Etiqueta, PreguntaPropia } from "./tipos";

export const MAX_PREGUNTAS = 3;
export const MODOS_PROPIOS: PreguntaPropia["modo"][] = ["verdad", "reto", "yo_nunca"];
const TRAGOS_PROPIOS: Record<PreguntaPropia["modo"], number> = { verdad: 2, reto: 2, yo_nunca: 1 };

/** Valida una pregunta escrita por un jugador. Quita llaves que no sean nombres que el juego sepa poner. */
export function limpiarPregunta(p: unknown): Omit<PreguntaPropia, "id"> | null {
  if (!p || typeof p !== "object") return null;
  const { modo, texto, etiquetas } = p as Partial<PreguntaPropia>;
  if (!modo || !MODOS_PROPIOS.includes(modo) || typeof texto !== "string") return null;
  const limpio = texto
    .replace(/\{(?!(?:jugador|otro|derecha|izquierda|frente)\})([^{}]*)\}/g, "$1")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 200);
  if (limpio.length < 3) return null;
  return { modo, texto: limpio, etiquetas: (Array.isArray(etiquetas) ? etiquetas : []).filter((x): x is Etiqueta => x in ETIQUETAS) };
}

/** Limpia hasta 3 preguntas y les pone un id al azar (que no dice quién las escribió). */
export function prepararPreguntas(lista: unknown[], azar: Azar = Math.random): PreguntaPropia[] {
  return lista
    .map(limpiarPregunta)
    .filter((q): q is Omit<PreguntaPropia, "id"> => !!q)
    .slice(0, MAX_PREGUNTAS)
    .map((q) => ({ ...q, id: `P${Math.floor(azar() * 36 ** 8).toString(36)}` }));
}

/** Las preguntas convertidas en cartas, solo de los jugadores que siguen jugando. */
export function aCartas(preguntas: Record<string, PreguntaPropia[]> | undefined, jugadores: { id: string }[]): Carta[] {
  return Object.entries(preguntas ?? {})
    .filter(([autor]) => jugadores.some((j) => j.id === autor))
    .flatMap(([autor, ps]) => ps.map((q): Carta => ({
      id: q.id, modo: q.modo, nivel: 2, texto: q.texto, tragos: TRAGOS_PROPIOS[q.modo],
      requiere: null, etiquetas: q.etiquetas, rondas: null, autor,
    })));
}

/** Las cartas escritas por jugadores salen más seguido que las demás. */
export const esPropia = (c: Carta) => !!c.autor;
