export type Modo =
  | "verdad" | "reto" | "yo_nunca" | "mas_probable"
  | "pareja" | "duelo" | "regla" | "confesionario";

export type Etiqueta =
  | "sexo" | "ex" | "celos" | "contacto" | "beso"
  | "ropa" | "redes" | "cuerpo" | "dinero";

export type Nivel = 1 | 2 | 3 | 4;

export interface Carta {
  id: string;
  modo: Modo;
  nivel: Nivel;
  texto: string;
  tragos: number;
  requiere: "pareja" | "3+" | "todos" | null;
  etiquetas: Etiqueta[];
  rondas: number | null;
  /** Solo en las preguntas que escribe alguien de la sala: el id de quien la escribió. */
  autor?: string;
}

/** Pregunta o reto que escribe un jugador para su partida (máximo 3 por persona). */
export interface PreguntaPropia {
  /** Id al azar: no dice quién la escribió. */
  id: string;
  modo: "verdad" | "reto" | "yo_nunca";
  texto: string;
  /** De qué trata, para respetar los límites de los demás. */
  etiquetas: Etiqueta[];
}

export interface Penitencia {
  id: string;
  texto: string;
  etiquetas: Etiqueta[];
}

/** Para las cartas de besos y contacto: solo juntan hombre con mujer o mujer con mujer. */
export type Sexo = "h" | "m";

export interface Jugador {
  id: string;
  nombre: string;
  /** null = todavía no lo ha dicho (no se puede empezar así). */
  sexo: Sexo | null;
  /** false = no toma alcohol: cumple penitencias en vez de tragos */
  toma: boolean;
  parejaId: string | null;
  limites: Etiqueta[];
  tragos: number;
  penitencias: number;
  comodines: number;
}

/** Fiesta: todo mezclado. Parejas: solo cartas de pareja. */
export type TipoJuego = "fiesta" | "parejas";

/** Personas que una carta puede nombrar, además de quien tiene el turno. */
export type Variable = "otro" | "otro2" | "pareja" | "derecha" | "izquierda" | "frente";

export interface Ajustes {
  tipo: TipoJuego;
  comodines: number;
  aguaCada: number;
}

export interface ReglaActiva {
  cartaId: string;
  texto: string;
  tragos: number;
  hastaRonda: number;
}

export interface Turno {
  carta: Carta;
  jugadorId: string;
  /** Quién es cada variable de la carta: {derecha} → id del jugador, etc. */
  involucrados: Partial<Record<Variable, string>>;
  /** Texto con los nombres ya puestos */
  texto: string;
  /** Jugadores que participan (para cartas de grupo) */
  participantes: string[];
}

export interface Partida {
  jugadores: Jugador[];
  ajustes: Ajustes;
  /** índice del jugador de turno */
  turno: number;
  ronda: number;
  /** Cartas que ya salieron (también de partidas anteriores del mismo grupo, para no repetir). */
  usadas: string[];
  reglas: ReglaActiva[];
  actual: Turno | null;
  cartasJugadas: number;
  /** Preguntas escritas por los jugadores para esta partida (modo de un celular). */
  propias?: Carta[];
}
