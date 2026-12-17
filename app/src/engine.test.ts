import { describe, expect, it } from "vitest";
import { CARTAS, PENITENCIAS } from "./datos";
import {
  AJUSTES_INICIALES, armarTurno, cartaValida, cobrar, emparejar, modoPosible, nivelDeRonda,
  nuevaPartida, nuevoJugador, penitenciaPara, sacarCarta, siguienteTurno,
} from "./engine";
import type { Ajustes, Carta, Jugador, Partida } from "./tipos";

// Azar con semilla para que las pruebas sean repetibles.
function semilla(s = 42) {
  return () => ((s = (s * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32);
}

function grupo(nombres: string[]): Jugador[] {
  return nombres.map((n, i) => nuevoJugador(n, `j${i}`));
}

function partida(jugadores: Jugador[], ajustes: Partial<Ajustes> = {}): Partida {
  return nuevaPartida(jugadores, { ...AJUSTES_INICIALES, subidaAuto: false, nivelMax: 4, ...ajustes });
}

const carta = (c: Partial<Carta>): Carta => ({
  id: "X", modo: "verdad", nivel: 1, texto: "Hola", tragos: 1, requiere: null, etiquetas: [], rondas: null, ...c,
});

describe("banco de cartas", () => {
  it("todas las cartas usan solo variables conocidas", () => {
    for (const c of CARTAS) {
      const vars = [...c.texto.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
      expect(vars.every((v) => ["jugador", "otro", "pareja"].includes(v)), c.id).toBe(true);
    }
  });
});

describe("parejas", () => {
  it("emparejar une a los dos y deshace parejas anteriores", () => {
    let js = grupo(["Ana", "Luis", "Mía"]);
    js = emparejar(js, "j0", "j1");
    expect(js[0].parejaId).toBe("j1");
    expect(js[1].parejaId).toBe("j0");
    js = emparejar(js, "j0", "j2");
    expect(js[0].parejaId).toBe("j2");
    expect(js[2].parejaId).toBe("j0");
    expect(js[1].parejaId).toBeNull();
  });

  it("el modo pareja solo es posible si hay una pareja en la sala", () => {
    const js = grupo(["Ana", "Luis"]);
    expect(modoPosible("pareja", js)).toBe(false);
    expect(modoPosible("pareja", emparejar(js, "j0", "j1"))).toBe(true);
  });
});

describe("qué carta puede salir", () => {
  it("con 2 jugadores no salen votaciones ni confesionario", () => {
    const p = partida(grupo(["Ana", "Luis"]));
    const azar = semilla();
    for (let i = 0; i < 300; i++) {
      const { turno } = sacarCarta(p, CARTAS, azar);
      expect(["mas_probable", "confesionario"]).not.toContain(turno!.carta.modo);
    }
  });

  it("respeta los límites de quien tiene el turno", () => {
    const js = grupo(["Ana", "Luis", "Mía"]);
    js[0].limites = ["sexo", "beso"];
    const p = partida(js);
    for (const c of CARTAS) {
      if (cartaValida(c, js[0], p)) expect(c.etiquetas.some((e) => e === "sexo" || e === "beso"), c.id).toBe(false);
    }
  });

  it("una carta de grupo no sale si alguien de la sala tiene ese límite", () => {
    const js = grupo(["Ana", "Luis", "Mía"]);
    js[2].limites = ["ex"];
    const p = partida(js);
    const yoNuncaEx = carta({ modo: "yo_nunca", etiquetas: ["ex"] });
    expect(cartaValida(yoNuncaEx, js[0], p)).toBe(false);
  });

  it("{otro} nunca es alguien con ese límite", () => {
    const js = grupo(["Ana", "Luis", "Mía", "Pedro"]);
    js[1].limites = ["beso"];
    js[2].limites = ["beso"];
    const c = carta({ modo: "reto", texto: "Besa a {otro}", etiquetas: ["beso"] });
    const azar = semilla(7);
    for (let i = 0; i < 50; i++) expect(armarTurno(c, js[0], js, azar).otroId).toBe("j3");
  });

  it("si nadie puede ser {otro}, la carta no sale", () => {
    const js = grupo(["Ana", "Luis"]);
    js[1].limites = ["beso"];
    const c = carta({ modo: "reto", texto: "Besa a {otro}", etiquetas: ["beso"] });
    expect(cartaValida(c, js[0], partida(js))).toBe(false);
  });

  it("las cartas de pareja solo le salen a quien tiene su pareja en la sala", () => {
    const js = emparejar(grupo(["Ana", "Luis", "Mía"]), "j0", "j1");
    const p = partida(js);
    const c = CARTAS.find((x) => x.modo === "pareja")!;
    expect(cartaValida(c, js[0], p)).toBe(true);
    expect(cartaValida(c, js[2], p)).toBe(false);
    const t = armarTurno(c, js[0], js);
    expect(t.texto).not.toContain("{");
    expect(t.parejaId).toBe("j1");
  });

  it("no sube del nivel actual", () => {
    const p = partida(grupo(["Ana", "Luis", "Mía"]), { nivelMax: 2 });
    const azar = semilla(3);
    for (let i = 0; i < 300; i++) expect(sacarCarta(p, CARTAS, azar).turno!.carta.nivel).toBeLessThanOrEqual(2);
  });

  it("el nivel actual sale más que los anteriores", () => {
    const p = partida(grupo(["Ana", "Luis", "Mía"]), { nivelMax: 3 });
    const azar = semilla(9);
    const cuenta = [0, 0, 0, 0];
    let q = p;
    for (let i = 0; i < 60; i++) {
      const r = sacarCarta(q, CARTAS, azar);
      cuenta[r.turno!.carta.nivel - 1]++;
      q = { ...q, usadas: r.usadas };
    }
    expect(cuenta[2]).toBeGreaterThan(cuenta[0]);
    expect(cuenta[2]).toBeGreaterThan(cuenta[1]);
  });

  it("no repite cartas hasta que se acaban", () => {
    let p = partida(grupo(["Ana", "Luis", "Mía"]), { nivelMax: 1 });
    const azar = semilla(5);
    const vistas = new Set<string>();
    const total = CARTAS.filter((c) => cartaValida(c, p.jugadores[0], p)).length;
    for (let i = 0; i < total; i++) {
      const r = sacarCarta(p, CARTAS, azar);
      expect(vistas.has(r.turno!.carta.id)).toBe(false);
      vistas.add(r.turno!.carta.id);
      p = { ...p, usadas: r.usadas };
    }
    // Al acabarse, vuelve a barajar en vez de quedarse sin cartas.
    expect(sacarCarta(p, CARTAS, azar).turno).not.toBeNull();
  });

  it("los textos nunca quedan con variables sin reemplazar", () => {
    const js = emparejar(grupo(["Ana", "Luis", "Mía", "Pedro"]), "j0", "j1");
    const p = partida(js);
    for (const c of CARTAS) for (const j of js) {
      if (cartaValida(c, j, p)) expect(armarTurno(c, j, js).texto, c.id).not.toMatch(/\{\w+\}/);
    }
  });
});

describe("turnos, niveles y tragos", () => {
  it("la subida automática sube un nivel cada N rondas hasta el máximo", () => {
    const a = { ...AJUSTES_INICIALES, subidaAuto: true, rondasPorNivel: 2, nivelMax: 3 as const };
    expect([1, 2, 3, 4, 5, 6, 9].map((r) => nivelDeRonda(r, a))).toEqual([1, 1, 2, 2, 3, 3, 3]);
  });

  it("el turno da la vuelta, suma ronda y recuerda el agua", () => {
    let p = partida(grupo(["Ana", "Luis"]), { aguaCada: 2 });
    const aguas: boolean[] = [];
    for (let i = 0; i < 8; i++) {
      const r = siguienteTurno(p);
      p = r.partida;
      aguas.push(r.agua);
    }
    expect(p.ronda).toBe(5);
    expect(aguas).toEqual([false, false, false, true, false, false, false, true]);
  });

  it("las reglas vencen cuando pasan sus rondas", () => {
    let p = partida(grupo(["Ana", "Luis"]));
    p = { ...p, reglas: [{ cartaId: "REG", texto: "x", tragos: 1, hastaRonda: 1 }] };
    p = siguienteTurno(p).partida;
    expect(p.reglas).toHaveLength(1);
    p = siguienteTurno(p).partida;
    expect(p.reglas).toHaveLength(0);
  });

  it("quien no toma suma penitencias en vez de tragos", () => {
    const js = grupo(["Ana", "Luis"]);
    js[1].toma = false;
    const r = cobrar(js, ["j0", "j1"], 2);
    expect(r[0].tragos).toBe(2);
    expect(r[1].tragos).toBe(0);
    expect(r[1].penitencias).toBe(1);
  });

  it("las penitencias respetan los límites", () => {
    const j = { ...nuevoJugador("Ana", "j0"), limites: ["ropa", "contacto", "redes"] as Jugador["limites"] };
    const azar = semilla(1);
    for (let i = 0; i < 100; i++) {
      expect(penitenciaPara(j, PENITENCIAS, azar).etiquetas).toEqual([]);
    }
  });
});
