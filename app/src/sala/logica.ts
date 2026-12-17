// Lógica de la sala que corre en el celular del anfitrión. Funciones puras: reciben el estado
// y una acción (ya descifrada) y devuelven el estado nuevo. Reutiliza el motor del juego.
import { CARTAS, ETIQUETAS, PENITENCIAS } from "../datos";
import {
  cobrar, MODOS_DE_GRUPO, nuevaPartida, penitenciaPara, sacarCarta, siguienteTurno, textoTragos, todosEmparejados,
} from "../engine";
import type { Azar } from "../engine";
import type { Carta, Etiqueta, Jugador, Partida, TipoJuego } from "../tipos";
import type { Accion, Aviso, EstadoSala, JugadorSala, ModoConRespuesta, PreguntaPropia, Resultado } from "./tipos";

export const MAX_JUGADORES = 20;
export const MODOS_CON_RESPUESTA: ModoConRespuesta[] = ["yo_nunca", "mas_probable", "confesionario"];
/** Respuestas que nadie más puede ver, ni siquiera en el estado que se envía a los celulares. */
export const RESPUESTAS_SECRETAS: ModoConRespuesta[] = ["mas_probable", "confesionario"];
const MODOS_INDIVIDUALES = ["verdad", "reto", "pareja", "duelo"];

// Código de sala: 5 letras sin las que se confunden (I, O, 0, 1).
const LETRAS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function nuevoCodigo(azar: Azar = Math.random): string {
  return Array.from({ length: 5 }, () => LETRAS[Math.floor(azar() * LETRAS.length)]).join("");
}
export function normalizarCodigo(texto: string): string {
  return texto.toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/O/g, "0").replace(/I/g, "1").slice(0, 5);
}

export function nuevaSala(codigo: string, anfitrion: string, llave: JsonWebKey, tipo: TipoJuego): EstadoSala {
  return { codigo, anfitrion, llave, fase: "lobby", tipo, jugadores: [], partida: null, ronda: null, resultado: null, avisos: [], preguntas: {}, version: 1 };
}

// ---------- preguntas propias ----------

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

/** Las preguntas de la sala convertidas en cartas (solo las de jugadores que siguen en la sala). */
export function cartasPropias(e: EstadoSala): Carta[] {
  return Object.entries(e.preguntas ?? {})
    .filter(([autor]) => e.jugadores.some((j) => j.id === autor))
    .flatMap(([autor, ps]) => ps.map((q): Carta => ({
      id: q.id, modo: q.modo, nivel: 2, texto: q.texto, tragos: TRAGOS_PROPIOS[q.modo],
      requiere: null, etiquetas: q.etiquetas, rondas: null, autor,
    })));
}

const OCULTA: PreguntaPropia = { id: "", modo: "verdad", texto: "", etiquetas: [] };

/**
 * Lo que se envía a todos los celulares: sin límites, sin cartas usadas, sin respuestas secretas,
 * y de las preguntas propias solo cuántas hay (ni el texto ni quién escribió la carta que salió).
 */
export function publico(e: EstadoSala): EstadoSala {
  const sin = <T extends Jugador>(j: T): T => ({ ...j, limites: [] });
  const actual = e.partida?.actual;
  return {
    ...e,
    jugadores: e.jugadores.map(sin),
    preguntas: Object.fromEntries(Object.entries(e.preguntas ?? {}).map(([k, v]) => [k, v.map(() => OCULTA)])),
    partida: e.partida && {
      ...e.partida,
      usadas: [],
      jugadores: e.partida.jugadores.map(sin),
      actual: actual?.carta.autor ? { ...actual, carta: { ...actual.carta, autor: "sala" } } : e.partida.actual,
    },
    ronda: e.ronda && (RESPUESTAS_SECRETAS.includes(e.ronda.modo)
      ? { ...e.ronda, respuestas: Object.fromEntries(Object.keys(e.ronda.respuestas).map((k) => [k, true])) }
      : e.ronda),
  };
}

export function jugadorDeTurno(e: EstadoSala): JugadorSala | null {
  const id = e.partida?.jugadores[e.partida.turno]?.id;
  return e.jugadores.find((j) => j.id === id) ?? null;
}

/** ¿Este celular puede manejar el turno? El del jugador de turno, o el del anfitrión. */
export function controlaTurno(e: EstadoSala, dispositivo: string): boolean {
  return dispositivo === e.anfitrion || jugadorDeTurno(e)?.dispositivo === dispositivo;
}

export function porQueNoEmpieza(e: EstadoSala): string | null {
  if (e.jugadores.length < 2) return "Faltan jugadores";
  const sinLimites = e.jugadores.filter((j) => !j.listo);
  if (sinLimites.length) return `Falta que ${sinLimites.map((j) => j.nombre).join(", ")} ponga sus límites`;
  if (e.tipo === "parejas" && !todosEmparejados(e.jugadores)) return "Cada persona necesita su pareja";
  return null;
}

// ---------- juego ----------

function conCarta(e: EstadoSala, azar: Azar, excluir: string[] = []): EstadoSala {
  const p = e.partida!;
  // Las preguntas que escribió la gente de la sala salen más seguido, para que no se pierdan.
  const r = sacarCarta(p, [...CARTAS, ...cartasPropias(e)], azar, excluir, (c) => !!c.autor);
  const modo = r.turno?.carta.modo;
  return {
    ...e,
    partida: { ...p, actual: r.turno, usadas: r.usadas },
    ronda: modo && (MODOS_CON_RESPUESTA as string[]).includes(modo) ? { modo: modo as ModoConRespuesta, respuestas: {} } : null,
    resultado: null,
  };
}

function avisosDePenitencia(antes: Jugador[], despues: Jugador[], id: string, azar: Azar): Aviso[] {
  const lista = despues
    .filter((j) => j.penitencias > (antes.find((a) => a.id === j.id)?.penitencias ?? 0))
    .map((j) => ({ nombre: j.nombre, texto: penitenciaPara(j, PENITENCIAS, azar).texto }));
  return lista.length ? [{ id, t: "penitencias", lista }] : [];
}

const conAvisos = (e: EstadoSala, nuevos: Aviso[]): EstadoSala => (nuevos.length ? { ...e, avisos: [...e.avisos, ...nuevos].slice(-6) } : e);

/** Cobra los tragos, pasa al siguiente jugador y saca carta nueva. */
function avanzar(e: EstadoSala, ids: string[], tragos: number, azar: Azar, extra: Partial<Partida> = {}): EstadoSala {
  const p = e.partida!;
  const cobrados = cobrar(p.jugadores, ids, tragos);
  const r = siguienteTurno({ ...p, ...extra, jugadores: cobrados });
  const avisos = avisosDePenitencia(p.jugadores, cobrados, `p${e.version}`, azar);
  if (r.agua) avisos.push({ id: `a${e.version}`, t: "agua" });
  return conCarta(conAvisos({ ...e, partida: r.partida }, avisos), azar);
}

function calcularResultado(e: EstadoSala): Resultado {
  const p = e.partida!;
  const ronda = e.ronda!;
  const tragos = p.actual!.carta.tragos;
  const nombre = (id: string) => p.jugadores.find((j) => j.id === id)?.nombre ?? "";
  const r = ronda.respuestas;
  if (ronda.modo === "yo_nunca") {
    const toman = p.jugadores.filter((j) => r[j.id] === true).map((j) => j.id);
    return { titulo: toman.length ? `Toman ${textoTragos(tragos)}: ${toman.map(nombre).join(", ")}` : "Nadie lo ha hecho 😇", detalle: [], toman, tragos };
  }
  if (ronda.modo === "confesionario") {
    const si = Object.values(r).filter((v) => v === true).length;
    const total = Object.keys(r).length;
    const mayoria = si > p.jugadores.length / 2;
    return {
      titulo: `${si} de ${total} dijeron que SÍ`,
      detalle: [mayoria ? `La mayoría. ¡Todo el mundo toma ${textoTragos(tragos)}!` : "Se salvaron… por ahora."],
      toman: mayoria ? p.jugadores.map((j) => j.id) : [],
      tragos,
    };
  }
  // ¿Quién es más probable?: el más votado toma (si hay empate, todos los empatados).
  const votos = new Map<string, number>();
  for (const v of Object.values(r)) if (typeof v === "string") votos.set(v, (votos.get(v) ?? 0) + 1);
  const max = Math.max(0, ...votos.values());
  const toman = [...votos].filter(([, n]) => n === max && max > 0).map(([id]) => id);
  const detalle = [...votos].sort((a, b) => b[1] - a[1]).map(([id, n]) => `${nombre(id)}: ${n} ${n === 1 ? "voto" : "votos"}`);
  return { titulo: toman.length ? `Toma${toman.length > 1 ? "n" : ""} ${textoTragos(tragos)}: ${toman.map(nombre).join(", ")}` : "Nadie votó", detalle, toman, tragos };
}

function respuestaValida(e: EstadoSala, id: string, valor: boolean | string): boolean {
  if (!e.ronda) return false;
  if (e.ronda.modo === "mas_probable") return typeof valor === "string" && valor !== id && e.jugadores.some((j) => j.id === valor);
  return typeof valor === "boolean";
}

// ---------- reductor ----------

/**
 * Aplica una acción enviada por el celular `de`. Si no está permitida o no cambia nada,
 * devuelve el mismo estado (misma referencia).
 */
export function aplicar(e: EstadoSala, a: Accion, de: string, azar: Azar = Math.random): EstadoSala {
  const n = reducir(e, a, de, azar);
  return n === e ? e : { ...n, version: e.version + 1 };
}

function reducir(e: EstadoSala, a: Accion, de: string, azar: Azar): EstadoSala {
  const anfitrion = de === e.anfitrion;
  const jug = (id: string) => e.jugadores.find((j) => j.id === id);
  const esDueno = (id: string) => jug(id)?.dispositivo === de;
  const cambiarJugador = (id: string, c: Partial<JugadorSala>): EstadoSala => ({
    ...e,
    jugadores: e.jugadores.map((j) => (j.id === id ? { ...j, ...c } : j)),
    partida: e.partida && { ...e.partida, jugadores: e.partida.jugadores.map((j) => (j.id === id ? { ...j, ...c } : j)) },
  });
  const turno = e.partida?.actual;
  const controla = e.fase === "juego" && !!turno && controlaTurno(e, de);

  switch (a.t) {
    case "hola":
      return e;

    // ----- sala de espera -----
    case "tipo":
      return anfitrion && e.fase === "lobby" && a.tipo !== e.tipo ? { ...e, tipo: a.tipo } : e;
    case "agregar": {
      const nombre = a.nombre.trim().slice(0, 16);
      if (e.fase !== "lobby" || !nombre || !a.id || jug(a.id) || e.jugadores.length >= MAX_JUGADORES) return e;
      if (e.jugadores.some((j) => j.nombre.toLowerCase() === nombre.toLowerCase())) return e;
      const nuevo: JugadorSala = {
        id: a.id, nombre, toma: a.toma, parejaId: null, limites: [], tragos: 0, penitencias: 0, comodines: 0,
        dispositivo: de, invitado: a.invitado, listo: false,
      };
      return { ...e, jugadores: [...e.jugadores, nuevo] };
    }
    case "quitar": {
      if (e.fase !== "lobby" || !(anfitrion || esDueno(a.id))) return e;
      const { [a.id]: _fuera, ...preguntas } = e.preguntas ?? {};
      return { ...e, preguntas, jugadores: e.jugadores.filter((j) => j.id !== a.id).map((j) => (j.parejaId === a.id ? { ...j, parejaId: null } : j)) };
    }
    case "preguntas": {
      if (e.fase !== "lobby" || !esDueno(a.id) || !Array.isArray(a.preguntas)) return e;
      const limpias = a.preguntas.map(limpiarPregunta).filter((q): q is Omit<PreguntaPropia, "id"> => !!q).slice(0, MAX_PREGUNTAS);
      const conId = limpias.map((q) => ({ ...q, id: `P${Math.floor(azar() * 36 ** 8).toString(36)}` }));
      return { ...e, preguntas: { ...(e.preguntas ?? {}), [a.id]: conId } };
    }
    case "subir": {
      const i = e.jugadores.findIndex((j) => j.id === a.id);
      if (e.fase !== "lobby" || !anfitrion || i <= 0) return e;
      const js = [...e.jugadores];
      [js[i - 1], js[i]] = [js[i], js[i - 1]];
      return { ...e, jugadores: js };
    }
    case "toma":
      return jug(a.id) && (anfitrion || esDueno(a.id)) ? cambiarJugador(a.id, { toma: a.toma }) : e;
    case "pareja": {
      if (e.fase !== "lobby" || !jug(a.id) || !(anfitrion || esDueno(a.id)) || a.parejaId === a.id) return e;
      if (a.parejaId && !jug(a.parejaId)) return e;
      const viejas = [jug(a.id)!.parejaId, a.parejaId && jug(a.parejaId)!.parejaId];
      return {
        ...e,
        jugadores: e.jugadores.map((j) =>
          j.id === a.id ? { ...j, parejaId: a.parejaId }
          : j.id === a.parejaId ? { ...j, parejaId: a.id }
          : viejas.includes(j.id) ? { ...j, parejaId: null }
          : j),
      };
    }
    case "limites": {
      if (e.fase !== "lobby" || !esDueno(a.id) || !Array.isArray(a.limites)) return e;
      const limites = a.limites.filter((x): x is Etiqueta => x in ETIQUETAS);
      return cambiarJugador(a.id, { limites, listo: true });
    }
    case "reclamar": {
      const j = jug(a.id);
      return j && j.invitado && j.dispositivo !== de ? cambiarJugador(a.id, { dispositivo: de, invitado: false }) : e;
    }
    case "empezar": {
      if (!anfitrion || e.fase !== "lobby" || porQueNoEmpieza(e)) return e;
      const partida = nuevaPartida(e.jugadores, { tipo: e.tipo, comodines: 2, aguaCada: 5 });
      return conCarta({ ...e, fase: "juego", partida, avisos: [] }, azar);
    }

    // ----- juego -----
    case "resolver": {
      if (!controla || !MODOS_INDIVIDUALES.includes(turno!.carta.modo)) return e;
      const ids = a.ids.filter((id) => e.partida!.jugadores.some((j) => j.id === id));
      return avanzar(e, ids, turno!.carta.tragos, azar);
    }
    case "comodin": {
      const j = e.partida?.jugadores[e.partida.turno];
      if (!controla || !j || j.comodines < 1 || MODOS_DE_GRUPO.includes(turno!.carta.modo)) return e;
      const p = e.partida!;
      const jugadores = p.jugadores.map((x) => (x.id === j.id ? { ...x, comodines: x.comodines - 1 } : x));
      return conCarta({ ...e, partida: { ...p, jugadores } }, azar, [turno!.carta.id]);
    }
    case "rechazo":
      return controla && !MODOS_DE_GRUPO.includes(turno!.carta.modo) ? conCarta(e, azar, [turno!.carta.id]) : e;
    case "activarRegla": {
      if (!controla || turno!.carta.modo !== "regla") return e;
      const p = e.partida!;
      const regla = { cartaId: turno!.carta.id, texto: turno!.texto, tragos: turno!.carta.tragos, hastaRonda: p.ronda + (turno!.carta.rondas ?? 3) };
      return avanzar(e, [], 0, azar, { reglas: [...p.reglas, regla] });
    }
    case "responder": {
      if (e.fase !== "juego" || !e.ronda || e.resultado || !esDueno(a.id) || a.id in e.ronda.respuestas) return e;
      if (!respuestaValida(e, a.id, a.valor)) return e;
      const ronda = { ...e.ronda, respuestas: { ...e.ronda.respuestas, [a.id]: a.valor } };
      const sig = { ...e, ronda };
      const todos = e.partida!.jugadores.every((j) => j.id in ronda.respuestas);
      return todos ? { ...sig, resultado: calcularResultado(sig) } : sig;
    }
    case "cerrarRonda":
      return controla && e.ronda && !e.resultado ? { ...e, resultado: calcularResultado(e) } : e;
    case "siguiente":
      return controla && e.resultado ? avanzar(e, e.resultado.toman, e.resultado.tragos, azar) : e;
    case "romperRegla": {
      const p = e.partida;
      if (e.fase !== "juego" || !p || !p.reglas.some((r) => r.cartaId === a.cartaId)) return e;
      const regla = p.reglas.find((r) => r.cartaId === a.cartaId)!;
      const ids = a.ids.filter((id) => p.jugadores.some((j) => j.id === id));
      if (!ids.length) return e;
      const cobrados = cobrar(p.jugadores, ids, regla.tragos);
      return conAvisos({ ...e, partida: { ...p, jugadores: cobrados } }, avisosDePenitencia(p.jugadores, cobrados, `r${e.version}`, azar));
    }
    case "terminar":
      return anfitrion && e.fase === "juego" ? { ...e, fase: "final" } : e;
    case "volverAlLobby":
      // Para que entre gente nueva: se vuelve a la sala de espera y luego se empieza otra vez.
      return anfitrion && e.fase !== "lobby" ? { ...e, fase: "lobby", partida: null, ronda: null, resultado: null } : e;
    case "revancha": {
      if (!anfitrion || e.fase !== "final") return e;
      return conCarta({ ...e, fase: "juego", partida: nuevaPartida(e.jugadores, { tipo: e.tipo, comodines: 2, aguaCada: 5 }), avisos: [] }, azar);
    }
  }
}
