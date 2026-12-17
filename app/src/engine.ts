// Motor del juego: funciones puras, sin React. Todo lo que decide qué carta sale y a quién.
import type { Ajustes, Carta, Etiqueta, Jugador, Modo, Nivel, Partida, Penitencia, Turno } from "./tipos";

export type Azar = () => number;

/** Modos en los que la carta es para todo el grupo, no solo para quien tiene el turno. */
export const MODOS_DE_GRUPO: Modo[] = ["yo_nunca", "mas_probable", "confesionario", "regla"];
const MIN_JUGADORES: Partial<Record<Modo, number>> = { mas_probable: 3, confesionario: 3 };

export const AJUSTES_INICIALES: Ajustes = {
  nivelMax: 3,
  subidaAuto: true,
  rondasPorNivel: 3,
  modos: {
    verdad: true, reto: true, yo_nunca: true, mas_probable: true,
    pareja: true, duelo: true, regla: true, confesionario: true,
  },
  comodines: 2,
  aguaCada: 5,
};

export function nuevoJugador(nombre: string, id: string): Jugador {
  return { id, nombre: nombre.trim(), toma: true, parejaId: null, limites: [], tragos: 0, penitencias: 0, comodines: 0 };
}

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

/** Modos que se pueden jugar con estos jugadores (aunque el usuario los tenga encendidos). */
export function modoPosible(modo: Modo, jugadores: Jugador[]): boolean {
  if (jugadores.length < (MIN_JUGADORES[modo] ?? 2)) return false;
  if (modo === "pareja") return jugadores.some((j) => parejaEnSala(j, jugadores));
  return true;
}

/** Candidatos a {otro}: los demás jugadores cuyos límites no chocan con la carta. */
export function candidatosOtro(carta: Carta, j: Jugador, jugadores: Jugador[]): Jugador[] {
  return jugadores.filter((x) => x.id !== j.id && !choca(carta.etiquetas, x));
}

/** ¿Puede salirle esta carta a este jugador ahora mismo? */
export function cartaValida(carta: Carta, j: Jugador, p: Partida): boolean {
  const { jugadores, ajustes } = p;
  if (!ajustes.modos[carta.modo] || !modoPosible(carta.modo, jugadores)) return false;
  if (carta.nivel > p.nivelActual) return false;
  if (carta.requiere === "3+" && jugadores.length < 3) return false;

  if (MODOS_DE_GRUPO.includes(carta.modo)) {
    // Carta de grupo: nadie de la sala puede tener ese límite (así nadie revela sus límites).
    if (jugadores.some((x) => choca(carta.etiquetas, x))) return false;
  } else if (choca(carta.etiquetas, j)) return false;

  if (carta.requiere === "pareja" || carta.texto.includes("{pareja}")) {
    const pareja = parejaEnSala(j, jugadores);
    if (!pareja || choca(carta.etiquetas, pareja)) return false;
  }
  if (carta.texto.includes("{otro}") && candidatosOtro(carta, j, jugadores).length === 0) return false;
  return true;
}

function escoger<T>(lista: T[], azar: Azar): T {
  return lista[Math.floor(azar() * lista.length)];
}

/**
 * Escoge la próxima carta para el jugador de turno.
 * El nivel actual pesa 4 veces más que cada nivel anterior, para que haya variedad sin perder intensidad.
 * No repite cartas hasta que se acaban las válidas.
 */
export function sacarCarta(p: Partida, cartas: Carta[], azar: Azar = Math.random, excluir: string[] = []): { turno: Turno | null; usadas: string[] } {
  const j = p.jugadores[p.turno];
  const validas = cartas.filter((c) => !excluir.includes(c.id) && cartaValida(c, j, p));
  if (validas.length === 0) return { turno: null, usadas: p.usadas };

  let usadas = p.usadas;
  let frescas = validas.filter((c) => !usadas.includes(c.id));
  if (frescas.length === 0) {
    // Se acabaron: se vuelven a barajar las válidas.
    const ids = new Set(validas.map((c) => c.id));
    usadas = usadas.filter((id) => !ids.has(id));
    frescas = validas;
  }

  const niveles = [...new Set(frescas.map((c) => c.nivel))] as Nivel[];
  const peso = (n: Nivel) => (n === p.nivelActual ? 4 : 1);
  let tiro = azar() * niveles.reduce((s, n) => s + peso(n), 0);
  let nivel = niveles[0];
  for (const n of niveles) {
    tiro -= peso(n);
    if (tiro < 0) { nivel = n; break; }
  }
  const carta = escoger(frescas.filter((c) => c.nivel === nivel), azar);
  return { turno: armarTurno(carta, j, p.jugadores, azar), usadas: [...usadas, carta.id] };
}

export function armarTurno(carta: Carta, j: Jugador, jugadores: Jugador[], azar: Azar = Math.random): Turno {
  const otro = carta.texto.includes("{otro}") ? escoger(candidatosOtro(carta, j, jugadores), azar) : null;
  const pareja = carta.requiere === "pareja" || carta.texto.includes("{pareja}") ? parejaEnSala(j, jugadores) : null;
  const texto = carta.texto
    .replaceAll("{jugador}", j.nombre)
    .replaceAll("{otro}", otro?.nombre ?? "alguien")
    .replaceAll("{pareja}", pareja?.nombre ?? "tu pareja");
  const participantes = MODOS_DE_GRUPO.includes(carta.modo)
    ? jugadores.map((x) => x.id)
    : [j.id, otro?.id, pareja?.id].filter((x): x is string => !!x);
  return { carta, jugadorId: j.id, otroId: otro?.id ?? null, parejaId: pareja?.id ?? null, texto, participantes };
}

/** Nivel que toca en una ronda, según los ajustes. */
export function nivelDeRonda(ronda: number, a: Ajustes): Nivel {
  if (!a.subidaAuto) return a.nivelMax;
  return Math.min(a.nivelMax, 1 + Math.floor((ronda - 1) / a.rondasPorNivel)) as Nivel;
}

export function nuevaPartida(jugadores: Jugador[], ajustes: Ajustes): Partida {
  return {
    jugadores: jugadores.map((j) => ({ ...j, tragos: 0, penitencias: 0, comodines: ajustes.comodines })),
    ajustes,
    nivelActual: nivelDeRonda(1, ajustes),
    turno: 0,
    ronda: 1,
    usadas: [],
    reglas: [],
    actual: null,
    cartasJugadas: 0,
  };
}

/** Pasa al siguiente jugador. Devuelve también si toca recordar el agua. */
export function siguienteTurno(p: Partida): { partida: Partida; agua: boolean; subioNivel: boolean } {
  let { turno, ronda } = p;
  turno = (turno + 1) % p.jugadores.length;
  let rondaNueva = false;
  if (turno === 0) { ronda += 1; rondaNueva = true; }
  const nivelActual = nivelDeRonda(ronda, p.ajustes);
  return {
    partida: {
      ...p, turno, ronda, nivelActual, actual: null,
      reglas: p.reglas.filter((r) => r.hastaRonda >= ronda),
      cartasJugadas: p.cartasJugadas + (p.actual ? 1 : 0),
    },
    agua: rondaNueva && p.ajustes.aguaCada > 0 && (ronda - 1) % p.ajustes.aguaCada === 0,
    subioNivel: nivelActual > p.nivelActual,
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
  return escoger(ok.length ? ok : penitencias, azar);
}

export function textoTragos(n: number): string {
  return n === 1 ? "1 trago" : `${n} tragos`;
}
