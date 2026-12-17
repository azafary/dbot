import type { Etiqueta, Jugador, Partida, TipoJuego } from "../tipos";
import type { Sobre } from "./cifrado";

/** Un jugador de la sala: además de lo normal, en qué celular está. */
export interface JugadorSala extends Jugador {
  /** Celular que lo maneja (puede manejar a varios: los que no trajeron celular). */
  dispositivo: string;
  /** true = se agregó desde el celular de otra persona ("Agregar a alguien sin celular"). */
  invitado: boolean;
  /** Ya puso sus límites secretos. */
  listo: boolean;
}

export type ModoConRespuesta = "yo_nunca" | "mas_probable" | "confesionario";

/** Pregunta o reto que escribe un jugador para esta partida (máximo 3 por persona). */
export interface PreguntaPropia {
  /** Id al azar: no dice quién la escribió. */
  id: string;
  modo: "verdad" | "reto" | "yo_nunca";
  texto: string;
  /** De qué trata, para respetar los límites de los demás. */
  etiquetas: Etiqueta[];
}

/** Cartas de grupo en las que cada quien responde desde su celular. */
export interface Ronda {
  modo: ModoConRespuesta;
  /** jugadorId → respuesta (true/false, o el id del votado). En el estado público, solo `true` = ya respondió. */
  respuestas: Record<string, boolean | string>;
}

export interface Resultado {
  titulo: string;
  detalle: string[];
  toman: string[];
  tragos: number;
}

export type Aviso =
  | { id: string; t: "penitencias"; lista: { nombre: string; texto: string }[] }
  | { id: string; t: "agua" };

export interface EstadoSala {
  codigo: string;
  /** Celular del anfitrión: el que manda. */
  anfitrion: string;
  /** Llave pública del anfitrión, para cifrarle límites y respuestas secretas. */
  llave: JsonWebKey;
  fase: "lobby" | "juego" | "final";
  tipo: TipoJuego;
  /** En el orden en que están sentados. */
  jugadores: JugadorSala[];
  partida: Partida | null;
  ronda: Ronda | null;
  resultado: Resultado | null;
  /** Últimos avisos (penitencias, agua). Cada celular muestra los que no ha visto. */
  avisos: Aviso[];
  /** jugadorId → sus preguntas. En el estado público solo se sabe cuántas hay, no qué dicen. */
  preguntas: Record<string, PreguntaPropia[]>;
  version: number;
}

/** Lo que un celular le pide al anfitrión. */
export type Accion =
  | { t: "hola" }
  | { t: "tipo"; tipo: TipoJuego }
  | { t: "agregar"; id: string; nombre: string; toma: boolean; invitado: boolean }
  | { t: "quitar"; id: string }
  | { t: "subir"; id: string }
  | { t: "toma"; id: string; toma: boolean }
  | { t: "pareja"; id: string; parejaId: string | null }
  | { t: "limites"; id: string; limites: Etiqueta[] }
  | { t: "preguntas"; id: string; preguntas: Omit<PreguntaPropia, "id">[] }
  | { t: "reclamar"; id: string }
  | { t: "empezar" }
  | { t: "resolver"; ids: string[] }
  | { t: "comodin" }
  | { t: "rechazo" }
  | { t: "activarRegla" }
  | { t: "responder"; id: string; valor: boolean | string }
  | { t: "cerrarRonda" }
  | { t: "siguiente" }
  | { t: "romperRegla"; cartaId: string; ids: string[] }
  | { t: "terminar" }
  | { t: "revancha" }
  | { t: "volverAlLobby" };

/** Lo que viaja por la red: los límites y las respuestas secretas van cifrados al anfitrión. */
export type AccionEnviada =
  | Exclude<Accion, { t: "limites" } | { t: "responder" } | { t: "preguntas" }>
  | { t: "limites"; id: string; sobre: Sobre }
  | { t: "preguntas"; id: string; sobre: Sobre }
  | { t: "responder"; id: string; sobre: Sobre };
