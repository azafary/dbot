import { describe, expect, it } from "vitest";
import { CARTAS, PENITENCIAS } from "./datos";
import {
  AJUSTES_INICIALES, armarTurno, asientos, asignar, cartaValida, cobrar, emparejar, esIntima, nuevaPartida,
  nuevoJugador, penitenciaPara, puedenJuntarse, sacarCarta, siguienteTurno, todosEmparejados,
} from "./engine";
import { aCartas, esPropia, prepararPreguntas } from "./preguntas";
import type { Ajustes, Carta, Jugador, Partida, Turno } from "./tipos";

// Azar con semilla para que las pruebas sean repetibles.
function semilla(s = 42) {
  return () => ((s = (s * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32);
}

/** Por defecto todas mujeres, para que la regla de hombre y mujer no afecte las pruebas que no son de eso. */
function grupo(nombres: string[], sexos?: string): Jugador[] {
  return nombres.map((n, i) => nuevoJugador(n, `j${i}`, sexos?.[i] === "h" ? "h" : "m"));
}

function partida(jugadores: Jugador[], ajustes: Partial<Ajustes> = {}): Partida {
  return nuevaPartida(jugadores, { ...AJUSTES_INICIALES, ...ajustes });
}

const carta = (c: Partial<Carta>): Carta => ({
  id: "X", modo: "reto", nivel: 1, texto: "Hola", tragos: 1, requiere: null, etiquetas: [], rondas: null, ...c,
});

describe("banco de cartas", () => {
  it("todas las cartas usan solo variables conocidas", () => {
    const ok = ["jugador", "otro", "otro2", "pareja", "derecha", "izquierda", "frente"];
    for (const c of CARTAS) {
      for (const m of c.texto.matchAll(/\{(\w+)\}/g)) expect(ok, c.id).toContain(m[1]);
    }
  });

  it("hay muchos retos que involucran a otros jugadores", () => {
    const conOtros = CARTAS.filter((c) => c.modo === "reto" && /\{(otro|derecha|izquierda|frente)\}/.test(c.texto));
    expect(conOtros.length).toBeGreaterThanOrEqual(50);
  });
});

describe("parejas", () => {
  it("emparejar une a los dos y deshace parejas anteriores", () => {
    let js = grupo(["Ana", "Luis", "Mía"]);
    js = emparejar(js, "j0", "j1");
    expect([js[0].parejaId, js[1].parejaId]).toEqual(["j1", "j0"]);
    js = emparejar(js, "j0", "j2");
    expect([js[0].parejaId, js[1].parejaId, js[2].parejaId]).toEqual(["j2", null, "j0"]);
  });

  it("todosEmparejados exige que cada quien tenga su pareja", () => {
    const js = emparejar(grupo(["Ana", "Luis", "Mía"]), "j0", "j1");
    expect(todosEmparejados(js)).toBe(false);
    expect(todosEmparejados(js.slice(0, 2))).toBe(true);
  });
});

describe("todo mezclado y parejas aparte", () => {
  it("en Fiesta nunca salen cartas de pareja y salen todos los demás modos", () => {
    const p = partida(emparejar(grupo(["Ana", "Luis", "Mía", "Pedro"]), "j0", "j1"));
    const azar = semilla();
    const modos = new Set<string>();
    let q = p;
    for (let i = 0; i < 400; i++) {
      const r = sacarCarta(q, CARTAS, azar);
      modos.add(r.turno!.carta.modo);
      q = { ...q, usadas: r.usadas };
    }
    expect(modos.has("pareja")).toBe(false);
    expect([...modos].sort()).toEqual(["confesionario", "duelo", "mas_probable", "regla", "reto", "verdad", "yo_nunca"]);
  });

  it("en Fiesta salen cartas de todos los niveles mezcladas", () => {
    const p = partida(grupo(["Ana", "Luis", "Mía", "Pedro"]));
    const azar = semilla(8);
    const niveles = new Set<number>();
    let q = p;
    for (let i = 0; i < 30; i++) {
      const r = sacarCarta(q, CARTAS, azar);
      niveles.add(r.turno!.carta.nivel);
      q = { ...q, usadas: r.usadas };
    }
    expect(niveles.size).toBe(4);
  });

  it("en Parejas solo salen cartas de pareja", () => {
    const js = emparejar(emparejar(grupo(["Ana", "Luis", "Mía", "Pedro"]), "j0", "j1"), "j2", "j3");
    const p = partida(js, { tipo: "parejas" });
    const azar = semilla(2);
    for (let i = 0; i < 100; i++) {
      const t = sacarCarta({ ...p, turno: i % 4 }, CARTAS, azar).turno!;
      expect(t.carta.modo).toBe("pareja");
      expect(t.texto).not.toMatch(/\{\w+\}/);
    }
  });

  it("con 2 jugadores no salen votaciones ni confesionario", () => {
    const p = partida(grupo(["Ana", "Luis"]));
    const azar = semilla();
    for (let i = 0; i < 300; i++) {
      expect(["mas_probable", "confesionario"]).not.toContain(sacarCarta(p, CARTAS, azar).turno!.carta.modo);
    }
  });
});

describe("asientos: derecha, izquierda y frente", () => {
  it("se calculan en círculo según el orden de la lista", () => {
    expect(asientos(0, 4)).toEqual({ derecha: 1, izquierda: 3, frente: 2 });
    expect(asientos(3, 4)).toEqual({ derecha: 0, izquierda: 2, frente: 1 });
    expect(asientos(1, 5)).toEqual({ derecha: 2, izquierda: 0, frente: 3 });
    expect(asientos(0, 3).frente).toBeNull();
    expect(asientos(0, 2)).toEqual({ derecha: 1, izquierda: 1, frente: 1 });
  });

  it("pone los nombres correctos en la carta", () => {
    const js = grupo(["Ana", "Luis", "Mía", "Pedro"]);
    const c = carta({ texto: "Besa a {derecha}, a {izquierda} y a {frente}" });
    expect(armarTurno(c, js[0], js).texto).toBe("Besa a Luis, a Pedro y a Mía");
  });

  it("con 2 jugadores no sale una carta que pide derecha e izquierda a la vez", () => {
    const js = grupo(["Ana", "Luis"]);
    expect(cartaValida(carta({ texto: "{derecha} y {izquierda}" }), js[0], partida(js))).toBe(false);
    expect(cartaValida(carta({ texto: "Besa a {derecha}" }), js[0], partida(js))).toBe(true);
  });

  it("con 3 jugadores no sale una carta que pide a alguien al frente", () => {
    const js = grupo(["Ana", "Luis", "Mía"]);
    expect(cartaValida(carta({ texto: "Mira a {frente}" }), js[0], partida(js))).toBe(false);
  });

  it("si quien está a la derecha tiene ese límite, la carta no sale en ese turno", () => {
    const js = grupo(["Ana", "Luis", "Mía", "Pedro"]);
    js[1].limites = ["beso"];
    const c = carta({ texto: "Besa a {derecha}", etiquetas: ["beso"] });
    expect(cartaValida(c, js[0], partida(js))).toBe(false); // Luis está a la derecha de Ana
    expect(cartaValida(c, js[1], partida(js))).toBe(false); // Luis no puede besar
    expect(cartaValida(c, js[2], partida(js))).toBe(true); // a la derecha de Mía está Pedro
  });
});

describe("límites", () => {
  it("respeta los límites de quien tiene el turno", () => {
    const js = grupo(["Ana", "Luis", "Mía"]);
    js[0].limites = ["sexo", "beso"];
    const p = partida(js);
    for (const c of CARTAS) {
      if (cartaValida(c, js[0], p)) expect(c.etiquetas.some((e) => e === "sexo" || e === "beso"), c.id).toBe(false);
    }
  });

  it("una carta de grupo o de 'todos' no sale si alguien de la sala tiene ese límite", () => {
    const js = grupo(["Ana", "Luis", "Mía"]);
    js[2].limites = ["beso"];
    const p = partida(js);
    expect(cartaValida(carta({ modo: "yo_nunca", etiquetas: ["beso"] }), js[0], p)).toBe(false);
    expect(cartaValida(carta({ requiere: "todos", etiquetas: ["beso"] }), js[0], p)).toBe(false);
  });

  it("{otro} y {otro2} son personas distintas, sin ese límite y distintas de quien juega", () => {
    const js = grupo(["Ana", "Luis", "Mía", "Pedro", "Sofía"]);
    js[1].limites = ["beso"];
    const c = carta({ texto: "{otro} y {otro2}", etiquetas: ["beso"], requiere: "3+" });
    const azar = semilla(7);
    for (let i = 0; i < 50; i++) {
      const r = asignar(c, js[0], js, azar)!;
      expect(r.otro).not.toBe(r.otro2);
      expect([r.otro, r.otro2]).not.toContain("j0");
      expect([r.otro, r.otro2]).not.toContain("j1");
    }
  });

  it("nunca sale una carta con variables sin reemplazar ni con alguien que tenga ese límite", () => {
    const js = grupo(["Ana", "Luis", "Mía", "Pedro", "Sofía"]);
    js[3].limites = ["beso", "contacto"];
    const p = partida(js);
    for (const c of CARTAS) for (const j of js) {
      if (!cartaValida(c, j, p)) continue;
      const t = armarTurno(c, j, js);
      expect(t.texto, c.id).not.toMatch(/\{\w+\}/);
      if (c.etiquetas.includes("beso") || c.etiquetas.includes("contacto")) expect(t.participantes, c.id).not.toContain("j3");
    }
  });

  it("las penitencias respetan los límites", () => {
    const j = { ...nuevoJugador("Ana", "j0", "m"), limites: ["ropa", "contacto", "redes"] as Jugador["limites"] };
    const azar = semilla(1);
    for (let i = 0; i < 100; i++) expect(penitenciaPara(j, PENITENCIAS, azar).etiquetas).toEqual([]);
  });
});

describe("turnos y tragos", () => {
  it("no repite cartas hasta que se acaban", () => {
    let p = partida(grupo(["Ana", "Luis", "Mía"]));
    const azar = semilla(5);
    const vistas = new Set<string>();
    const total = CARTAS.filter((c) => cartaValida(c, p.jugadores[0], p)).length;
    for (let i = 0; i < total; i++) {
      const r = sacarCarta(p, CARTAS, azar);
      expect(vistas.has(r.turno!.carta.id)).toBe(false);
      vistas.add(r.turno!.carta.id);
      p = { ...p, usadas: r.usadas };
    }
    expect(sacarCarta(p, CARTAS, azar).turno).not.toBeNull();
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
    expect([r[0].tragos, r[1].tragos, r[1].penitencias]).toEqual([2, 0, 1]);
  });
});

describe("preguntas propias en el modo de un celular", () => {
  const propias = (autor: string) => aCartas({ [autor]: prepararPreguntas([
    { modo: "verdad", texto: "¿Qué harías con {derecha} a solas?", etiquetas: [] },
    { modo: "reto", texto: "Dale un abrazo a {izquierda}", etiquetas: ["contacto"] },
  ], semilla(3)) }, [{ id: autor }]);

  it("salen durante la partida, seguido, y nunca a quien las escribió", () => {
    const js = grupo(["Ana", "Luis", "Mía"]);
    let p = nuevaPartida(js, AJUSTES_INICIALES, propias("j0"));
    const azar = semilla(21);
    const vistas = new Set<string>();
    for (let i = 0; i < 30; i++) {
      const r = sacarCarta(p, [...CARTAS, ...(p.propias ?? [])], azar, [], esPropia);
      const t = r.turno!;
      if (t.carta.autor) {
        vistas.add(t.carta.id);
        expect(t.jugadorId).not.toBe("j0");
        expect(t.texto).not.toMatch(/\{\w+\}/);
      }
      p = { ...siguienteTurno({ ...p, actual: t, usadas: r.usadas }).partida };
    }
    expect(vistas.size).toBe(2);
  });

  it("también salen en el modo Parejas", () => {
    const js = emparejar(grupo(["Ana", "Luis"]), "j0", "j1");
    const p = nuevaPartida(js, { ...AJUSTES_INICIALES, tipo: "parejas" }, propias("j0"));
    const t = sacarCarta({ ...p, turno: 1 }, [...CARTAS, ...(p.propias ?? [])], () => 0.01, [], esPropia).turno!;
    expect(t.carta.autor).toBe("j0");
  });

  it("si quien la escribió ya no juega, sus preguntas no salen", () => {
    expect(aCartas({ fulano: prepararPreguntas([{ modo: "verdad", texto: "¿Algo?", etiquetas: [] }]) }, [{ id: "j0" }])).toEqual([]);
  });
});

/** Juega `turnos` turnos seguidos (resolviendo sin cobrar) y devuelve cada turno. */
function jugar(p: Partida, turnos: number, azar = semilla(7)): { turnos: Turno[]; partida: Partida } {
  const lista: Turno[] = [];
  for (let i = 0; i < turnos; i++) {
    const r = sacarCarta(p, [...CARTAS, ...(p.propias ?? [])], azar, [], esPropia);
    lista.push(r.turno!);
    p = siguienteTurno({ ...p, actual: r.turno, usadas: r.usadas }).partida;
  }
  return { turnos: lista, partida: p };
}

describe("hombre y mujer en las cartas íntimas", () => {
  const sexo = (js: Jugador[], id: string) => js.find((j) => j.id === id)!.sexo;
  /** Las personas que la carta junta: quien juega y las que nombra. */
  const juntos = (t: Turno) => [t.jugadorId, ...Object.entries(t.involucrados).filter(([v]) => v !== "pareja").map(([, id]) => id)];

  it("besos, contacto y sexo nunca juntan a dos hombres (16 jugadores, 8 y 8)", () => {
    const js = grupo(Array.from({ length: 16 }, (_, i) => `P${i}`), "hhmhmmhmhhmmhmhm");
    const { turnos } = jugar(partida(js), 16 * 30);
    let intimas = 0, hm = 0, mm = 0;
    for (const t of turnos) {
      if (!esIntima(t.carta)) continue;
      intimas++;
      const ids = t.carta.requiere === "todos" ? js.map((j) => j.id) : juntos(t);
      const yo = js.find((j) => j.id === t.jugadorId)!;
      for (const id of ids) {
        if (id === yo.id) continue;
        const otro = js.find((j) => j.id === id)!;
        expect(puedenJuntarse(yo, otro), `${t.carta.id}: ${t.texto}`).toBe(true);
        if (yo.sexo !== otro.sexo) hm++; else mm++;
      }
      if (t.carta.requiere !== "todos") {
        for (const a of ids) for (const b of ids) if (a !== b) expect(sexo(js, a) === "h" && sexo(js, b) === "h", t.carta.id).toBe(false);
      }
    }
    expect(intimas).toBeGreaterThan(40);
    expect(hm).toBeGreaterThan(10); // hombre con mujer sí sale
    expect(mm).toBeGreaterThan(5); // mujer con mujer también
  });

  it("si a tu derecha hay otro hombre, no sale «besa a {derecha}» en ese turno", () => {
    const beso = carta({ texto: "Dale un beso a {derecha}", etiquetas: ["beso"] });
    const p = (sexos: string) => partida(grupo(["A", "B", "C"], sexos));
    expect(cartaValida(beso, p("hhm").jugadores[0], p("hhm"))).toBe(false);
    expect(cartaValida(beso, p("hmh").jugadores[0], p("hmh"))).toBe(true);
    expect(cartaValida(beso, p("mmh").jugadores[0], p("mmh"))).toBe(true);
    expect(cartaValida(beso, p("mhh").jugadores[0], p("mhh"))).toBe(true);
  });

  it("{otro} solo escoge a alguien que pueda juntarse con quien juega", () => {
    const js = grupo(["Juan", "Pedro", "Luis", "Ana"], "hhhm");
    const reto = carta({ texto: "Bésale el cuello a {otro}", etiquetas: ["beso"] });
    for (let i = 0; i < 30; i++) expect(asignar(reto, js[0], js, semilla(i))!.otro).toBe("j3");
    // y entre {otro} y {otro2} tampoco puede haber dos hombres
    const trio = carta({ texto: "{otro} y {otro2} se dan un pico", etiquetas: ["beso"], requiere: "3+" });
    expect(asignar(trio, js[0], js)).toBeNull();
    expect(asignar(trio, js[3], grupo(["Juan", "Pedro", "Mía", "Ana"], "hhmm"))).not.toBeNull();
  });

  it("las cartas «con cada persona» íntimas no le salen a un hombre si hay otro hombre", () => {
    const todos = carta({ texto: "Dale un beso en el cachete a cada persona", etiquetas: ["beso"], requiere: "todos" });
    const js = grupo(["Juan", "Ana", "Luis", "Mía"], "hmhm");
    const p = partida(js);
    expect(cartaValida(todos, js[0], p)).toBe(false);
    expect(cartaValida(todos, js[1], p)).toBe(true);
  });

  it("lo que no es íntimo sí junta a dos hombres (duelos, votaciones)", () => {
    const duelo = carta({ modo: "duelo", texto: "{jugador} vs {otro}: piedra, papel o tijera" });
    const js = grupo(["Juan", "Pedro"], "hh");
    expect(cartaValida(duelo, js[0], partida(js))).toBe(true);
    expect(esIntima(carta({ modo: "duelo", etiquetas: ["sexo"] }))).toBe(false);
    expect(esIntima(carta({ modo: "reto", etiquetas: ["sexo"] }))).toBe(true);
    expect(esIntima(carta({ modo: "pareja", etiquetas: ["beso"] }))).toBe(false);
  });

  it("en un grupo de puros hombres no salen retos íntimos de «escoge a alguien»", () => {
    const js = grupo(["A", "B", "C", "D", "E"], "hhhhh");
    const { turnos } = jugar(partida(js), 150);
    expect(turnos.filter((t) => esIntima(t.carta) && !["regla", "yo_nunca", "mas_probable", "confesionario"].includes(t.carta.modo))).toEqual([]);
    expect(turnos.filter((t) => t.carta.modo === "reto").length).toBeGreaterThan(30);
  });

  it("si no se sabe el sexo, se cuenta como hombre", () => {
    const a = nuevoJugador("A", "a"), b = nuevoJugador("B", "b"), m = nuevoJugador("M", "m", "m");
    expect(puedenJuntarse(a, b)).toBe(false);
    expect(puedenJuntarse(a, m)).toBe(true);
  });
});

describe("variedad: menos repeticiones", () => {
  it("con 16 jugadores, en 6 rondas no se repite ninguna carta", () => {
    const js = grupo(Array.from({ length: 16 }, (_, i) => `P${i}`), "hmhmhmhmhmhmhmhm");
    const { turnos } = jugar(partida(js), 16 * 6);
    const ids = turnos.map((t) => t.carta.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("los retos son el tipo que más sale, pero salen todos los tipos", () => {
    const js = grupo(Array.from({ length: 8 }, (_, i) => `P${i}`), "hmhmhmhm");
    const { turnos } = jugar(partida(js), 200, semilla(99));
    const cuenta = (m: string) => turnos.filter((t) => t.carta.modo === m).length / turnos.length;
    expect(cuenta("reto")).toBeGreaterThan(0.33);
    expect(cuenta("reto")).toBeLessThan(0.55);
    for (const m of ["verdad", "yo_nunca", "mas_probable", "duelo", "confesionario", "regla"]) expect(cuenta(m), m).toBeGreaterThan(0.01);
  });

  it("una partida nueva recuerda lo que salió en la anterior", () => {
    const js = grupo(Array.from({ length: 16 }, (_, i) => `P${i}`), "hmhmhmhmhmhmhmhm");
    const una = jugar(partida(js), 16 * 6, semilla(1));
    const otra = jugar(nuevaPartida(js, AJUSTES_INICIALES, [], una.partida.usadas), 16 * 6, semilla(2));
    const antes = new Set(una.turnos.map((t) => t.carta.id));
    expect(otra.turnos.filter((t) => antes.has(t.carta.id))).toEqual([]);
  });

  it("el historial no guarda las preguntas propias de otras partidas", () => {
    const p = nuevaPartida(grupo(["A", "B"]), AJUSTES_INICIALES, [], ["RET-1-01", "Pabc123", "VER-2-03"]);
    expect(p.usadas).toEqual(["RET-1-01", "VER-2-03"]);
  });
});
