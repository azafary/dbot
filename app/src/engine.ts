// Motor del juego: funciones puras, sin React. Todo lo que decide qué carta sale y a quién.
import type { Ajustes, Carta, Etiqueta, Jugador, Modo, Partida, Penitencia, Sexo, Turno, Variable } from "./tipos";

export type Azar = () => number;

/** Modos en los que la carta es para todo el grupo, no solo para quien tiene el turno. */
export const MODOS_DE_GRUPO: Modo[] = ["yo_nunca", "mas_probable", "confesionario", "regla"];
const MIN_JUGADORES: Partial<Record<Modo, number>> = { mas_probable: 3, confesionario: 3 };
const POSICIONES = ["derecha", "izquierda", "frente"] as const;

export const AJUSTES_INICIALES: Ajustes = { tipo: "fiesta", comodines: 2, aguaCada: 5 };

export function nuevoJugador(nombre: string, id: string, sexo: Sexo | null = null): Jugador {
  return { id, nombre: nombre.trim(), sexo, toma: true, parejaId: null, limites: [], tragos: 0, penitencias: 0, comodines: 0 };
}

/**
 * ¿La carta junta a las personas que nombra con besos, contacto o en plan sexual?
 * Entonces solo se juntan hombre con mujer o mujer con mujer, nunca dos hombres.
 * (Las del modo Parejas no cuentan: ahí cada quien juega con su pareja.)
 */
export function esIntima(c: Carta): boolean {
  if (c.modo === "pareja") return false;
  if (c.etiquetas.some((e) => e === "beso" || e === "contacto")) return true;
  return (c.modo === "verdad" || c.modo === "reto") && c.etiquetas.some((e) => e === "sexo" || e === "cuerpo");
}

/** Hombre con mujer, mujer con hombre o mujer con mujer. Si no se sabe, se cuenta como hombre (lo más prudente). */
export function puedenJuntarse(a: Jugador, b: Jugador): boolean {
  return a.sexo === "m" || b.sexo === "m";
}

export const faltaSexo = (jugadores: Jugador[]) => jugadores.filter((j) => j.sexo !== "h" && j.sexo !== "m");

/** ¿Las etiquetas de la carta chocan con los límites de este jugador? */
export function choca(etiquetas: Etiqueta[], j: Jugador): boolean {
  return etiquetas.some((e) => j.limites.includes(e));
}

export function parejaEnSala(j: Jugador, jugadores: Jugador[]): Jugador | null {
  return (j.parejaId && jugadores.find((x) => x.id === j.parejaId)) || null;
}

/** Une a dos jugadores como pareja (y deshace las parejas anteriores de ambos). */
export function emparejar(jugadores: Jugador[], aId: string, bId: string | null): Jugador[] {
  const viejaDeA = jugadores.find((j) => j.id === aId)?.parejaId;
  const viejaDeB = bId ? jugadores.find((j) => j.id === bId)?.parejaId : null;
  return jugadores.map((j) => {
    if (j.id === aId) return { ...j, parejaId: bId };
    if (bId && j.id === bId) return { ...j, parejaId: aId };
    if (j.id === viejaDeA || (viejaDeB && j.id === viejaDeB)) return { ...j, parejaId: null };
    return j;
  });
}

/** En el modo Parejas, cada jugador tiene que tener su pareja en la sala. */
export function todosEmparejados(jugadores: Jugador[]): boolean {
  return jugadores.length >= 2 && jugadores.every((j) => parejaEnSala(j, jugadores));
}

/**
 * Quién está a la derecha, a la izquierda y al frente, según el orden en que se agregaron
 * (que es el orden en que están sentados en círculo). Con 2 jugadores, el otro está en todas
 * partes; con 3 no hay "frente".
 */
export function asientos(i: number, n: number): Record<(typeof POSICIONES)[number], number | null> {
  if (n < 2) return { derecha: null, izquierda: null, frente: null };
  return {
    derecha: (i + 1) % n,
    izquierda: (i - 1 + n) % n,
    frente: n === 2 ? (i + 1) % n : n >= 4 ? (i + Math.floor(n / 2)) % n : null,
  };
}

const usa = (c: Carta, v: Variable) => c.texto.includes(`{${v}}`);
const NOMBRA_A_ALGUIEN = /\{(otro|otro2|pareja|derecha|izquierda|frente)\}/;

/** Modos que se pueden jugar con estos jugadores. */
export function modoPosible(modo: Modo, jugadores: Jugador[]): boolean {
  return jugadores.length >= (MIN_JUGADORES[modo] ?? 2);
}

/**
 * Decide quién es cada variable de la carta ({derecha}, {otro}…), respetando los límites.
 * Con `azar` escoge a {otro}/{otro2} al azar; sin él, solo comprueba que se pueda.
 * Devuelve null si la carta no se puede armar para este jugador.
 */
export function asignar(carta: Carta, j: Jugador, jugadores: Jugador[], azar?: Azar): Partial<Record<Variable, string>> | null {
  const i = jugadores.findIndex((x) => x.id === j.id);
  const sillas = asientos(i, jugadores.length);
  const r: Partial<Record<Variable, string>> = {};
  const usados = new Set([j.id]);
  // En las cartas íntimas, cada persona nueva tiene que poder juntarse con todas las que ya están en la carta.
  const intima = esIntima(carta);
  const juntos: Jugador[] = [j];
  const cabe = (x: Jugador) => !intima || juntos.every((y) => puedenJuntarse(x, y));

  for (const pos of POSICIONES) {
    if (!usa(carta, pos)) continue;
    const k = sillas[pos];
    if (k === null) return null;
    const x = jugadores[k];
    if (usados.has(x.id) || choca(carta.etiquetas, x) || !cabe(x)) return null;
    usados.add(x.id);
    juntos.push(x);
    r[pos] = x.id;
  }
  if (carta.requiere === "pareja" || usa(carta, "pareja")) {
    // Su pareja declarada siempre vale con él o ella.
    const p = parejaEnSala(j, jugadores);
    if (!p || choca(carta.etiquetas, p) || (intima && !juntos.slice(1).every((y) => puedenJuntarse(p, y)))) return null;
    usados.add(p.id);
    juntos.push(p);
    r.pareja = p.id;
  }
  for (const v of ["otro", "otro2"] as const) {
    if (!usa(carta, v)) continue;
    const libres = jugadores.filter((x) => !usados.has(x.id) && !choca(carta.etiquetas, x) && cabe(x));
    if (libres.length === 0) return null;
    const x = azar ? libres[Math.floor(azar() * libres.length)] : libres[0];
    usados.add(x.id);
    juntos.push(x);
    r[v] = x.id;
  }
  return r;
}

/** ¿Puede salirle esta carta a este jugador ahora mismo? */
export function cartaValida(carta: Carta, j: Jugador, p: Partida): boolean {
  const { jugadores, ajustes } = p;
  // Fiesta: todo mezclado menos las de pareja. Parejas: solo esas. Las escritas por jugadores valen en los dos.
  if (!carta.autor && (ajustes.tipo === "parejas") !== (carta.modo === "pareja")) return false;
  // A nadie le sale su propia pregunta (en las de grupo sí participa).
  if (carta.autor && carta.autor === j.id && !MODOS_DE_GRUPO.includes(carta.modo)) return false;
  if (!modoPosible(carta.modo, jugadores)) return false;
  if (carta.requiere === "3+" && jugadores.length < 3) return false;

  if (MODOS_DE_GRUPO.includes(carta.modo) || carta.requiere === "todos") {
    // Carta de todo el grupo: nadie de la sala puede tener ese límite (así nadie revela sus límites).
    if (jugadores.some((x) => choca(carta.etiquetas, x))) return false;
  } else if (choca(carta.etiquetas, j)) return false;
  // "Con cada persona de la sala": si es íntima, quien tiene el turno tiene que poder juntarse con todos.
  if (carta.requiere === "todos" && esIntima(carta) && jugadores.some((x) => x.id !== j.id && !puedenJuntarse(j, x))) return false;
  // "Escoge a alguien y bésale": si en la sala no hay nadie con quien pueda juntarse, no sale.
  if (esIntima(carta) && !MODOS_DE_GRUPO.includes(carta.modo) && !NOMBRA_A_ALGUIEN.test(carta.texto)
    && !jugadores.some((x) => x.id !== j.id && puedenJuntarse(j, x))) return false;

  return asignar(carta, j, jugadores) !== null;
}

/** Con qué probabilidad sale una carta prioritaria (por ejemplo, las preguntas de la sala) mientras queden. */
export const PROB_PRIORIDAD = 0.35;

/**
 * Qué tan seguido sale cada tipo de carta. Primero se escoge el tipo y después una carta de ese tipo,
 * así los retos (que son la mayoría) no tapan a los demás y cada partida se siente variada.
 */
export const PESO_MODO: Record<Modo, number> = {
  reto: 0.5, verdad: 0.18, yo_nunca: 0.11, mas_probable: 0.08, duelo: 0.05, confesionario: 0.04, regla: 0.04, pareja: 1,
};
/** El tipo que acaba de salir pesa menos en el siguiente turno, para que no salgan seguidos. */
const REPETIR_MODO = 0.6;

/**
 * Escoge al azar la próxima carta para el jugador de turno. No repite hasta que se acaban las válidas
 * (también recuerda las de partidas anteriores si se pasan en `p.usadas`).
 * Si se da `prioridad`, esas cartas salen más seguido mientras queden sin usar.
 */
export function sacarCarta(
  p: Partida, cartas: Carta[], azar: Azar = Math.random, excluir: string[] = [], prioridad?: (c: Carta) => boolean,
): { turno: Turno | null; usadas: string[] } {
  const j = p.jugadores[p.turno];
  const fuera = new Set(excluir);
  const validas = cartas.filter((c) => !fuera.has(c.id) && cartaValida(c, j, p));
  if (validas.length === 0) return { turno: null, usadas: p.usadas };

  let usadas = p.usadas;
  const yaSalieron = new Set(usadas);
  let frescas = validas.filter((c) => !yaSalieron.has(c.id));
  if (frescas.length === 0) {
    // Se acabaron: se vuelven a barajar las válidas.
    const ids = new Set(validas.map((c) => c.id));
    usadas = usadas.filter((id) => !ids.has(id));
    frescas = validas;
  }
  const prioritarias = prioridad ? frescas.filter(prioridad) : [];
  const grupo = prioritarias.length && azar() < PROB_PRIORIDAD ? prioritarias : delModo(frescas, modoAnterior(p, cartas), azar);
  const carta = grupo[Math.floor(azar() * grupo.length)];
  return { turno: armarTurno(carta, j, p.jugadores, azar), usadas: [...usadas, carta.id] };
}

function modoAnterior(p: Partida, cartas: Carta[]): Modo | undefined {
  const id = p.usadas[p.usadas.length - 1];
  return id ? cartas.find((c) => c.id === id)?.modo : undefined;
}

/** Escoge un tipo de carta según PESO_MODO (entre los que quedan) y devuelve las cartas de ese tipo. */
function delModo(frescas: Carta[], anterior: Modo | undefined, azar: Azar): Carta[] {
  const porModo = new Map<Modo, Carta[]>();
  for (const c of frescas) porModo.set(c.modo, [...(porModo.get(c.modo) ?? []), c]);
  const pesos = [...porModo.keys()].map((m) => [m, PESO_MODO[m] * (m === anterior && porModo.size > 1 ? REPETIR_MODO : 1)] as const);
  const total = pesos.reduce((t, [, w]) => t + w, 0);
  let x = azar() * total;
  for (const [m, w] of pesos) {
    x -= w;
    if (x < 0) return porModo.get(m)!;
  }
  return porModo.get(pesos[pesos.length - 1][0])!;
}

export function armarTurno(carta: Carta, j: Jugador, jugadores: Jugador[], azar: Azar = Math.random): Turno {
  const involucrados = asignar(carta, j, jugadores, azar) ?? {};
  const nombre = (id?: string) => jugadores.find((x) => x.id === id)?.nombre ?? "alguien";
  const texto = carta.texto
    .replaceAll("{jugador}", j.nombre)
    .replace(/\{(otro2|otro|pareja|derecha|izquierda|frente)\}/g, (_, v: Variable) => nombre(involucrados[v]));
  const participantes = MODOS_DE_GRUPO.includes(carta.modo) || carta.requiere === "todos"
    ? jugadores.map((x) => x.id)
    : [j.id, ...new Set(Object.values(involucrados))];
  return { carta, jugadorId: j.id, involucrados, texto, participantes };
}

/** Cuántas cartas usadas se recuerdan de una partida a la siguiente. */
export const MAX_HISTORIAL = 1200;

/**
 * Partida nueva. `historial` son las cartas que ya salieron en partidas anteriores de este grupo:
 * no se repiten hasta que se acaben las demás.
 */
export function nuevaPartida(jugadores: Jugador[], ajustes: Ajustes, propias: Carta[] = [], historial: string[] = []): Partida {
  return {
    propias,
    jugadores: jugadores.map((j) => ({ ...j, tragos: 0, penitencias: 0, comodines: ajustes.comodines })),
    ajustes,
    turno: 0,
    ronda: 1,
    // Las preguntas propias de otras partidas no cuentan (sus ids no tienen guion).
    usadas: historial.filter((id) => id.includes("-")).slice(-MAX_HISTORIAL),
    reglas: [],
    actual: null,
    cartasJugadas: 0,
  };
}

/** Pasa al siguiente jugador. Devuelve también si toca recordar el agua. */
export function siguienteTurno(p: Partida): { partida: Partida; agua: boolean } {
  let { turno, ronda } = p;
  turno = (turno + 1) % p.jugadores.length;
  let rondaNueva = false;
  if (turno === 0) { ronda += 1; rondaNueva = true; }
  return {
    partida: {
      ...p, turno, ronda, actual: null,
      reglas: p.reglas.filter((r) => r.hastaRonda >= ronda),
      cartasJugadas: p.cartasJugadas + (p.actual ? 1 : 0),
    },
    agua: rondaNueva && p.ajustes.aguaCada > 0 && (ronda - 1) % p.ajustes.aguaCada === 0,
  };
}

/** Le cobra a varios jugadores. Quien no toma suma una penitencia en vez de tragos. */
export function cobrar(jugadores: Jugador[], ids: string[], tragos: number): Jugador[] {
  return jugadores.map((j) => {
    if (!ids.includes(j.id)) return j;
    return j.toma ? { ...j, tragos: j.tragos + tragos } : { ...j, penitencias: j.penitencias + 1 };
  });
}

export function penitenciaPara(j: Jugador, penitencias: Penitencia[], azar: Azar = Math.random): Penitencia {
  const ok = penitencias.filter((x) => !choca(x.etiquetas, j));
  return ok[Math.floor(azar() * ok.length)] ?? penitencias[0];
}

export function textoTragos(n: number): string {
  return n === 1 ? "1 trago" : `${n} tragos`;
}
