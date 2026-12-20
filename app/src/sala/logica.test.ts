import { describe, expect, it } from "vitest";
import { CARTAS } from "../datos";
import { armarTurno, esIntima } from "../engine";
import { abrir, generarLlaves, sellar } from "./cifrado";
import { aplicar, controlaTurno, jugadorDeTurno, normalizarCodigo, nuevaSala, nuevoCodigo, porQueNoEmpieza, publico } from "./logica";
import type { Accion, EstadoSala } from "./tipos";

function semilla(s = 11) {
  return () => ((s = (s * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32);
}
const azar = semilla();
const ANF = "cel-anfitrion", ANA = "cel-ana", LUIS = "cel-luis";

/** Aplica varias acciones seguidas, cada una desde su celular. */
function hacer(e: EstadoSala, ...pasos: [string, Accion][]): EstadoSala {
  return pasos.reduce((s, [de, a]) => aplicar(s, a, de, azar), e);
}

/** Sala con 4 jugadores listos: Ana y Luis con su cel, Pedro y Mía (sin cel) en el cel del anfitrión. */
function salaLista(): EstadoSala {
  let e = nuevaSala("ABCDE", ANF, {}, "fiesta");
  e = hacer(e,
    [ANF, { t: "agregar", id: "pedro", nombre: "Pedro", toma: true, sexo: "h", invitado: false }],
    [ANA, { t: "agregar", id: "ana", nombre: "Ana", toma: true, sexo: "m", invitado: false }],
    [LUIS, { t: "agregar", id: "luis", nombre: "Luis", toma: true, sexo: "h", invitado: false }],
    [ANF, { t: "agregar", id: "mia", nombre: "Mía", toma: false, sexo: "m", invitado: true }],
  );
  for (const [de, id] of [[ANF, "pedro"], [ANA, "ana"], [LUIS, "luis"], [ANF, "mia"]]) {
    e = aplicar(e, { t: "limites", id, limites: id === "mia" ? ["beso"] : [] }, de, azar);
  }
  return e;
}

/** Pone una carta concreta en juego (para probar cada modo). */
function conCarta(e: EstadoSala, id: string): EstadoSala {
  const carta = CARTAS.find((c) => c.id === id)!;
  const p = e.partida!;
  const actual = armarTurno(carta, p.jugadores[p.turno], p.jugadores, azar);
  const modo = carta.modo as "yo_nunca" | "mas_probable" | "confesionario";
  const conRonda = ["yo_nunca", "mas_probable", "confesionario"].includes(modo);
  return { ...e, partida: { ...p, actual }, ronda: conRonda ? { modo, respuestas: {} } : null, resultado: null };
}

const primera = (modo: string) => CARTAS.find((c) => c.modo === modo && c.etiquetas.length === 0)!.id;

describe("código de sala", () => {
  it("tiene 5 caracteres fáciles de leer y se normaliza al escribirlo", () => {
    for (let i = 0; i < 50; i++) expect(nuevoCodigo(azar)).toMatch(/^[A-HJ-NP-Z2-9]{5}$/);
    expect(normalizarCodigo(" ab-c d e ")).toBe("ABCDE");
  });
});

describe("sala de espera", () => {
  it("cada jugador queda en el celular que lo agregó, y no se repiten nombres", () => {
    let e = salaLista();
    expect(e.jugadores.map((j) => [j.nombre, j.dispositivo, j.invitado])).toEqual([
      ["Pedro", ANF, false], ["Ana", ANA, false], ["Luis", LUIS, false], ["Mía", ANF, true],
    ]);
    e = aplicar(e, { t: "agregar", id: "x", nombre: "ana", toma: true, sexo: "h", invitado: false }, LUIS);
    expect(e.jugadores).toHaveLength(4);
  });

  it("solo el anfitrión ordena los asientos y empieza", () => {
    let e = salaLista();
    expect(aplicar(e, { t: "subir", id: "ana" }, ANA)).toBe(e);
    e = aplicar(e, { t: "subir", id: "ana" }, ANF);
    expect(e.jugadores[0].nombre).toBe("Ana");
    expect(aplicar(e, { t: "empezar" }, ANA).fase).toBe("lobby");
    expect(aplicar(e, { t: "empezar" }, ANF).fase).toBe("juego");
  });

  it("no empieza hasta que todos pongan sus límites", () => {
    let e = nuevaSala("ABCDE", ANF, {}, "fiesta");
    e = hacer(e, [ANA, { t: "agregar", id: "ana", nombre: "Ana", toma: true, sexo: "m", invitado: false }],
      [LUIS, { t: "agregar", id: "luis", nombre: "Luis", toma: true, sexo: "h", invitado: false }],
      [ANA, { t: "limites", id: "ana", limites: [] }]);
    expect(porQueNoEmpieza(e)).toBe("Falta que Luis ponga sus límites");
    expect(aplicar(e, { t: "empezar" }, ANF).fase).toBe("lobby");
  });

  it("nadie puede poner los límites de otro", () => {
    const e = salaLista();
    expect(aplicar(e, { t: "limites", id: "ana", limites: ["sexo"] }, LUIS)).toBe(e);
  });

  it("'Soy yo': un invitado se pasa a su propio celular, pero nadie se puede robar a alguien con celular", () => {
    let e = salaLista();
    e = aplicar(e, { t: "reclamar", id: "mia" }, "cel-mia");
    expect(e.jugadores.find((j) => j.id === "mia")).toMatchObject({ dispositivo: "cel-mia", invitado: false });
    expect(aplicar(e, { t: "reclamar", id: "ana" }, "cel-otro")).toBe(e);
  });

  it("en Parejas no empieza hasta que todos tengan pareja", () => {
    let e: EstadoSala = { ...salaLista(), tipo: "parejas" };
    expect(porQueNoEmpieza(e)).toBe("Cada persona necesita su pareja");
    e = hacer(e, [ANA, { t: "pareja", id: "ana", parejaId: "luis" }], [ANF, { t: "pareja", id: "pedro", parejaId: "mia" }]);
    expect(porQueNoEmpieza(e)).toBeNull();
  });
});

describe("lo que ven los demás celulares", () => {
  it("nunca incluye límites, cartas usadas ni respuestas secretas", () => {
    let e = aplicar(salaLista(), { t: "empezar" }, ANF, azar);
    e = conCarta(e, primera("confesionario"));
    e = aplicar(e, { t: "responder", id: "ana", valor: true }, ANA);
    const pub = publico(e);
    const texto = JSON.stringify(pub);
    expect(texto).not.toContain('"beso"');
    expect(pub.partida!.usadas).toEqual([]);
    expect(pub.ronda!.respuestas).toEqual({ ana: true });
    // y el anfitrión sí conserva todo
    expect(e.jugadores.find((j) => j.id === "mia")!.limites).toEqual(["beso"]);
  });
});

describe("turnos en la sala", () => {
  it("solo el celular del jugador de turno (o el anfitrión) maneja el turno", () => {
    const e = aplicar(salaLista(), { t: "empezar" }, ANF, azar);
    const quien = jugadorDeTurno(e)!; // Pedro, que está en el cel del anfitrión
    expect(quien.nombre).toBe("Pedro");
    expect(controlaTurno(e, ANF)).toBe(true);
    expect(controlaTurno(e, ANA)).toBe(false);
    const v = conCarta(e, primera("verdad"));
    expect(aplicar(v, { t: "resolver", ids: [] }, ANA)).toBe(v);
    const tras = aplicar(v, { t: "resolver", ids: ["pedro"] }, ANF);
    expect(tras.partida!.jugadores.find((j) => j.id === "pedro")!.tragos).toBe(CARTAS.find((c) => c.id === primera("verdad"))!.tragos);
    expect(jugadorDeTurno(tras)!.nombre).toBe("Ana");
    expect(controlaTurno(tras, ANA)).toBe(true);
  });

  it("confesionario: cada uno responde desde su cel; el anfitrión responde por los que no tienen", () => {
    let e = conCarta(aplicar(salaLista(), { t: "empezar" }, ANF, azar), primera("confesionario"));
    expect(aplicar(e, { t: "responder", id: "mia", valor: true }, ANA)).toBe(e); // Ana no puede responder por Mía
    e = hacer(e, [ANA, { t: "responder", id: "ana", valor: true }], [LUIS, { t: "responder", id: "luis", valor: true }],
      [ANF, { t: "responder", id: "pedro", valor: false }]);
    expect(e.resultado).toBeNull();
    e = aplicar(e, { t: "responder", id: "mia", valor: true }, ANF);
    expect(e.resultado!.titulo).toBe("3 de 4 dijeron que SÍ");
    expect(e.resultado!.toman).toHaveLength(4);
    const tragos = e.resultado!.tragos;
    e = aplicar(e, { t: "siguiente" }, ANF);
    const p = e.partida!;
    expect(p.jugadores.find((j) => j.id === "ana")!.tragos).toBe(tragos);
    expect(p.jugadores.find((j) => j.id === "mia")!.penitencias).toBe(1); // Mía no toma
    expect(e.avisos.some((a) => a.t === "penitencias")).toBe(true);
  });

  it("no se puede responder dos veces", () => {
    let e = conCarta(aplicar(salaLista(), { t: "empezar" }, ANF, azar), primera("yo_nunca"));
    e = aplicar(e, { t: "responder", id: "ana", valor: true }, ANA);
    expect(aplicar(e, { t: "responder", id: "ana", valor: false }, ANA)).toBe(e);
  });

  it("¿quién es más probable?: gana el más votado, con empates, y nadie se vota a sí mismo", () => {
    let e = conCarta(aplicar(salaLista(), { t: "empezar" }, ANF, azar), primera("mas_probable"));
    expect(aplicar(e, { t: "responder", id: "ana", valor: "ana" }, ANA)).toBe(e);
    e = hacer(e, [ANA, { t: "responder", id: "ana", valor: "luis" }], [LUIS, { t: "responder", id: "luis", valor: "ana" }],
      [ANF, { t: "responder", id: "pedro", valor: "luis" }], [ANF, { t: "responder", id: "mia", valor: "ana" }]);
    expect(e.resultado!.toman.sort()).toEqual(["ana", "luis"]);
    expect(e.resultado!.detalle).toEqual(["Luis: 2 votos", "Ana: 2 votos"]);
  });

  it("el anfitrión puede cerrar una votación si alguien no responde", () => {
    let e = conCarta(aplicar(salaLista(), { t: "empezar" }, ANF, azar), primera("yo_nunca"));
    e = aplicar(e, { t: "responder", id: "ana", valor: true }, ANA);
    expect(aplicar(e, { t: "cerrarRonda" }, LUIS)).toBe(e);
    e = aplicar(e, { t: "cerrarRonda" }, ANF);
    expect(e.resultado!.toman).toEqual(["ana"]);
  });

  it("comodín: cambia la carta y gasta un comodín", () => {
    let e = conCarta(aplicar(salaLista(), { t: "empezar" }, ANF, azar), primera("verdad"));
    const antes = e.partida!.actual!.carta.id;
    e = aplicar(e, { t: "comodin" }, ANF);
    expect(e.partida!.actual!.carta.id).not.toBe(antes);
    expect(e.partida!.jugadores[0].comodines).toBe(1);
  });

  it("romper una regla le cobra a quien la rompió", () => {
    let e = aplicar(salaLista(), { t: "empezar" }, ANF, azar);
    e = conCarta(e, primera("regla"));
    e = aplicar(e, { t: "activarRegla" }, ANF);
    const regla = e.partida!.reglas[0];
    e = aplicar(e, { t: "romperRegla", cartaId: regla.cartaId, ids: ["luis"] }, ANA);
    expect(e.partida!.jugadores.find((j) => j.id === "luis")!.tragos).toBe(regla.tragos);
  });

  it("revancha: vuelve a empezar con los mismos jugadores y todo en cero", () => {
    let e = conCarta(aplicar(salaLista(), { t: "empezar" }, ANF, azar), primera("verdad"));
    e = aplicar(e, { t: "resolver", ids: ["pedro"] }, ANF);
    e = aplicar(e, { t: "terminar" }, ANF);
    expect(e.fase).toBe("final");
    e = aplicar(e, { t: "revancha" }, ANF);
    expect(e.fase).toBe("juego");
    expect(e.partida!.jugadores.every((j) => j.tragos === 0)).toBe(true);
  });

  it("cada cambio sube la versión y lo que no cambia nada no la sube", () => {
    const e = salaLista();
    expect(aplicar(e, { t: "hola" }, ANA)).toBe(e);
    expect(aplicar(e, { t: "subir", id: "ana" }, ANF).version).toBe(e.version + 1);
  });
});

describe("cifrado al anfitrión", () => {
  it("solo el anfitrión puede abrir lo que le mandan", async () => {
    const anf = await generarLlaves();
    const otro = await generarLlaves();
    const sobre = await sellar(anf.publica, { limites: ["sexo", "beso"] });
    expect(JSON.stringify(sobre)).not.toContain("sexo");
    expect(await abrir(anf.privada, sobre)).toEqual({ limites: ["sexo", "beso"] });
    await expect(abrir(otro.privada, sobre)).rejects.toThrow();
  });
});

describe("gente que llega tarde", () => {
  it("un invitado puede pasarse a su propio celular a mitad de partida y sigue con sus tragos", () => {
    let e = conCarta(aplicar(salaLista(), { t: "empezar" }, ANF, azar), primera("confesionario"));
    e = hacer(e, [ANA, { t: "responder", id: "ana", valor: true }], [LUIS, { t: "responder", id: "luis", valor: true }],
      [ANF, { t: "responder", id: "pedro", valor: true }], [ANF, { t: "responder", id: "mia", valor: true }], [ANF, { t: "siguiente" }]);
    const penitencias = e.partida!.jugadores.find((j) => j.id === "mia")!.penitencias;
    e = aplicar(e, { t: "reclamar", id: "mia" }, "cel-mia");
    expect(e.jugadores.find((j) => j.id === "mia")!.dispositivo).toBe("cel-mia");
    expect(e.partida!.jugadores.find((j) => j.id === "mia")!.penitencias).toBe(penitencias);
    // y ya responde desde su celular, no desde el del anfitrión
    e = conCarta(e, primera("yo_nunca"));
    expect(aplicar(e, { t: "responder", id: "mia", valor: true }, ANF)).toBe(e);
    expect(aplicar(e, { t: "responder", id: "mia", valor: true }, "cel-mia")).not.toBe(e);
  });

  it("el anfitrión puede volver a la sala de espera para que entre más gente", () => {
    let e = aplicar(salaLista(), { t: "empezar" }, ANF, azar);
    expect(aplicar(e, { t: "volverAlLobby" }, ANA)).toBe(e);
    e = aplicar(e, { t: "volverAlLobby" }, ANF);
    expect(e.fase).toBe("lobby");
    e = aplicar(e, { t: "agregar", id: "sofia", nombre: "Sofía", toma: true, sexo: "m", invitado: false }, "cel-sofia");
    expect(e.jugadores).toHaveLength(5);
  });
});

describe("preguntas propias de cada jugador", () => {
  const tres = [
    { modo: "verdad" as const, texto: "¿Quién de aquí te gusta en secreto?", etiquetas: [] },
    { modo: "reto" as const, texto: "Dale un abrazo a {derecha} y dile algo bonito", etiquetas: [] },
    { modo: "yo_nunca" as const, texto: "Yo nunca he dormido en un motel", etiquetas: ["sexo" as const] },
  ];

  it("cada quien agrega hasta 3, solo las suyas y solo en la sala de espera", () => {
    let e = salaLista();
    e = aplicar(e, { t: "preguntas", id: "ana", preguntas: [...tres, tres[0]] }, ANA);
    expect(e.preguntas.ana).toHaveLength(3);
    expect(aplicar(e, { t: "preguntas", id: "ana", preguntas: tres }, LUIS)).toBe(e);
    const jugando = aplicar(e, { t: "empezar" }, ANF);
    expect(aplicar(jugando, { t: "preguntas", id: "luis", preguntas: tres }, LUIS)).toBe(jugando);
  });

  it("limpia textos vacíos y llaves que el juego no sabe llenar", () => {
    let e = salaLista();
    e = aplicar(e, { t: "preguntas", id: "ana", preguntas: [
      { modo: "verdad", texto: "  ", etiquetas: [] },
      { modo: "reto", texto: "Besa a {derecha} y a {fulano}", etiquetas: ["beso", "inventada" as never] },
    ] }, ANA);
    expect(e.preguntas.ana).toEqual([expect.objectContaining({ texto: "Besa a {derecha} y a fulano", etiquetas: ["beso"] })]);
  });

  it("nadie más ve qué escribió cada quien: solo cuántas hay", () => {
    let e = aplicar(salaLista(), { t: "preguntas", id: "ana", preguntas: tres }, ANA);
    const pub = publico(e);
    expect(pub.preguntas.ana).toHaveLength(3);
    expect(JSON.stringify(pub)).not.toContain("motel");
    // y cuando sale una en el juego, no dice quién la escribió
    e = aplicar(e, { t: "empezar" }, ANF, azar);
    let vista = null;
    for (let i = 0; i < 60 && !vista; i++) {
      if (e.partida!.actual?.carta.autor) vista = publico(e).partida!.actual!;
      else e = aplicar(e, { t: "comodin" }, ANF) === e ? aplicar(conCarta(e, primera("verdad")), { t: "resolver", ids: [] }, ANF) : aplicar(e, { t: "comodin" }, ANF);
    }
    expect(vista).not.toBeNull();
    expect(vista!.carta.autor).toBe("sala");
    expect(JSON.stringify(vista!.carta)).not.toContain("ana");
  });

  it("a nadie le sale su propia pregunta, y salen seguido durante la partida", () => {
    let e = aplicar(salaLista(), { t: "preguntas", id: "luis", preguntas: tres.slice(0, 2) }, LUIS);
    e = aplicar(e, { t: "preguntas", id: "pedro", preguntas: [{ modo: "verdad", texto: "¿Cuál es tu mayor secreto?", etiquetas: [] }] }, ANF);
    e = aplicar(e, { t: "empezar" }, ANF, azar);
    const salieron = new Set<string>();
    for (let i = 0; i < 40; i++) {
      const t = e.partida!.actual!;
      if (t.carta.autor) {
        salieron.add(t.carta.id);
        expect(t.carta.autor).not.toBe(t.jugadorId);
      }
      // avanza el turno respondiendo lo que haga falta
      if (e.ronda) for (const j of e.jugadores) e = aplicar(e, { t: "responder", id: j.id, valor: e.ronda?.modo === "mas_probable" ? e.jugadores.find((x) => x.id !== j.id)!.id : true }, j.dispositivo);
      if (e.resultado) e = aplicar(e, { t: "siguiente" }, ANF);
      else if (t.carta.modo === "regla") e = aplicar(e, { t: "activarRegla" }, ANF);
      else e = aplicar(e, { t: "resolver", ids: t.carta.modo === "duelo" ? [t.jugadorId] : [] }, ANF);
    }
    expect(salieron.size).toBe(3);
  });

  it("respetan los límites: una pregunta marcada 'sexo' no sale para quien tiene ese límite", () => {
    let e = salaLista();
    e = aplicar(e, { t: "limites", id: "ana", limites: ["sexo"] }, ANA);
    e = aplicar(e, { t: "preguntas", id: "luis", preguntas: [{ modo: "verdad", texto: "¿Cuál ha sido tu mejor noche?", etiquetas: ["sexo"] }] }, LUIS);
    e = aplicar(e, { t: "empezar" }, ANF, azar);
    for (let i = 0; i < 80; i++) {
      const t = e.partida!.actual!;
      if (t.carta.autor) expect(t.jugadorId).not.toBe("ana");
      e = aplicar(conCarta(e, primera("verdad")), { t: "resolver", ids: [] }, ANF);
    }
  });

  it("si alguien sale de la sala, sus preguntas también", () => {
    let e = aplicar(salaLista(), { t: "preguntas", id: "luis", preguntas: tres }, LUIS);
    e = aplicar(e, { t: "quitar", id: "luis" }, ANF);
    expect(e.preguntas.luis).toBeUndefined();
  });
});

describe("hombre o mujer en la sala", () => {
  it("no se empieza hasta que cada quien diga si es hombre o mujer; lo cambia el dueño o el anfitrión", () => {
    let e = nuevaSala("ABCDE", ANF, {}, "fiesta");
    e = hacer(e,
      [ANA, { t: "agregar", id: "ana", nombre: "Ana", toma: true, invitado: false }],
      [LUIS, { t: "agregar", id: "luis", nombre: "Luis", toma: true, sexo: "h", invitado: false }],
      [ANA, { t: "limites", id: "ana", limites: [] }], [LUIS, { t: "limites", id: "luis", limites: [] }]);
    expect(porQueNoEmpieza(e)).toBe("Falta decir si Ana es hombre o mujer");
    expect(aplicar(e, { t: "sexo", id: "ana", sexo: "m" }, LUIS)).toBe(e);
    expect(aplicar(e, { t: "sexo", id: "ana", sexo: "x" as never }, ANA)).toBe(e);
    const dueno = aplicar(e, { t: "sexo", id: "ana", sexo: "m" }, ANA);
    expect(dueno.jugadores[0].sexo).toBe("m");
    expect(porQueNoEmpieza(dueno)).toBeNull();
    expect(aplicar(e, { t: "sexo", id: "ana", sexo: "m" }, ANF).jugadores[0].sexo).toBe("m");
    // ya jugando no se cambia
    const jugando = aplicar(dueno, { t: "empezar" }, ANF);
    expect(aplicar(jugando, { t: "sexo", id: "ana", sexo: "h" }, ANA)).toBe(jugando);
  });

  it("las cartas íntimas de la sala nunca juntan a dos hombres", () => {
    let e = aplicar(salaLista(), { t: "empezar" }, ANF, azar);
    const sexo = (id: string) => e.jugadores.find((j) => j.id === id)!.sexo;
    for (let i = 0; i < 200; i++) {
      const t = e.partida!.actual!;
      const ids = [t.jugadorId, ...Object.values(t.involucrados)];
      if (esIntima(t.carta)) for (const a of ids) for (const b of ids) if (a !== b) expect(sexo(a) === "h" && sexo(b) === "h", t.carta.id).toBe(false);
      e = aplicar(conCarta(e, primera("verdad")), { t: "resolver", ids: [] }, ANF);
      e = aplicar(e, { t: "rechazo" }, ANF); // saca otra carta para el siguiente
    }
  });

  it("la revancha y volver a la sala de espera recuerdan las cartas que ya salieron", () => {
    let e = aplicar(salaLista(), { t: "empezar" }, ANF, azar);
    const vistas = new Set<string>();
    const turno = () => {
      const t = e.partida!.actual!;
      vistas.add(t.carta.id);
      if (e.ronda) for (const j of e.jugadores) e = aplicar(e, { t: "responder", id: j.id, valor: e.ronda?.modo === "mas_probable" ? e.jugadores.find((x) => x.id !== j.id)!.id : false }, j.dispositivo);
      if (e.resultado) e = aplicar(e, { t: "siguiente" }, ANF);
      else if (t.carta.modo === "regla") e = aplicar(e, { t: "activarRegla" }, ANF);
      else e = aplicar(e, { t: "resolver", ids: t.carta.modo === "duelo" ? [t.jugadorId] : [] }, ANF);
    };
    for (let i = 0; i < 30; i++) turno();
    expect(publico(e).historial).toEqual([]);
    e = aplicar(e, { t: "volverAlLobby" }, ANF);
    expect(e.historial!.length).toBeGreaterThanOrEqual(30);
    e = aplicar(e, { t: "empezar" }, ANF, azar);
    expect(vistas.has(e.partida!.actual!.carta.id)).toBe(false);
    const antes = new Set(vistas);
    for (let i = 0; i < 30; i++) { expect(antes.has(e.partida!.actual!.carta.id)).toBe(false); turno(); }
    e = aplicar(aplicar(e, { t: "terminar" }, ANF), { t: "revancha" }, ANF, azar);
    expect(vistas.has(e.partida!.actual!.carta.id)).toBe(false);
  });
});
