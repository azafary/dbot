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
  requiere: "pareja" | "3+" | null;
  etiquetas: Etiqueta[];
  rondas: number | null;
}

export interface Penitencia {
  id: string;
  texto: string;
  etiquetas: Etiqueta[];
}

export interface Jugador {
  id: string;
  nombre: string;
  /** false = no toma alcohol: cumple penitencias en vez de tragos */
  toma: boolean;
  parejaId: string | null;
  limites: Etiqueta[];
  tragos: number;
  penitencias: number;
  comodines: number;
}

export interface Ajustes {
  nivelMax: Nivel;
  subidaAuto: boolean;
  rondasPorNivel: number;
  modos: Record<Modo, boolean>;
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
  otroId: string | null;
  parejaId: string | null;
  /** Texto con los nombres ya puestos */
  texto: string;
  /** Jugadores que participan (para cartas de grupo) */
  participantes: string[];
}

export interface Partida {
  jugadores: Jugador[];
  ajustes: Ajustes;
  nivelActual: Nivel;
  /** índice del jugador de turno */
  turno: number;
  ronda: number;
  usadas: string[];
  reglas: ReglaActiva[];
  actual: Turno | null;
  cartasJugadas: number;
}
