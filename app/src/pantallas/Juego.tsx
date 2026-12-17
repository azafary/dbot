import { useEffect, useState } from "react";
import { CARTAS, MODOS, PENITENCIAS } from "../datos";
import { cobrar, MODOS_DE_GRUPO, nivelDeRonda, penitenciaPara, sacarCarta, siguienteTurno, textoTragos } from "../engine";
import type { Jugador, Nivel, Partida, ReglaActiva } from "../tipos";
import { Hoja, Nivel as ChipNivel, Selector, Tapa } from "../ui";
import { EscogerNivel } from "./Ajustes";

type Aviso =
  | { t: "penitencias"; lista: { nombre: string; texto: string }[] }
  | { t: "agua" }
  | { t: "nivel"; n: Nivel };

type Fase =
  | { t: "carta" }
  | { t: "confesion"; i: number; visto: boolean; si: number }
  | { t: "revelar"; si: number };

/** Pone una carta nueva para el jugador de turno. */
function conCarta(p: Partida, excluir: string[] = []): Partida {
  const r = sacarCarta(p, CARTAS, Math.random, excluir);
  return { ...p, actual: r.turno, usadas: r.usadas };
}

function avisosDePenitencia(antes: Jugador[], despues: Jugador[]): Aviso[] {
  const lista = despues
    .filter((j) => j.penitencias > (antes.find((a) => a.id === j.id)?.penitencias ?? 0))
    .map((j) => ({ nombre: j.nombre, texto: penitenciaPara(j, PENITENCIAS).texto }));
  return lista.length ? [{ t: "penitencias", lista }] : [];
}

export function Juego({ partida, onCambio, onTerminar }: {
  partida: Partida;
  onCambio: (p: Partida) => void;
  onTerminar: () => void;
}) {
  const [fase, setFase] = useState<Fase>({ t: "carta" });
  const [quien, setQuien] = useState<string[]>([]);
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const [menu, setMenu] = useState(false);
  const [rota, setRota] = useState<ReglaActiva | null>(null);
  const [quienRompio, setQuienRompio] = useState<string[]>([]);

  const { jugadores, actual } = partida;
  const nombre = (id: string | null) => jugadores.find((j) => j.id === id)?.nombre ?? "";
  const jugador = jugadores[partida.turno];

  // Al entrar sin carta (partida nueva o recién cargada), se saca una.
  useEffect(() => {
    if (!actual) onCambio(conCarta(partida));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actual === null]);

  function resolver(ids: string[], tragos: number, extra: Partial<Partida> = {}) {
    const cobrados = cobrar(jugadores, ids, tragos);
    const r = siguienteTurno({ ...partida, ...extra, jugadores: cobrados });
    const cola: Aviso[] = [...avisosDePenitencia(jugadores, cobrados)];
    if (r.agua) cola.push({ t: "agua" });
    if (r.subioNivel) cola.push({ t: "nivel", n: r.partida.nivelActual });
    setAvisos(cola);
    setQuien([]);
    setFase({ t: "carta" });
    onCambio(conCarta(r.partida));
  }

  function comodin() {
    if (!actual || jugador.comodines < 1) return;
    const js = jugadores.map((j) => (j.id === jugador.id ? { ...j, comodines: j.comodines - 1 } : j));
    onCambio(conCarta({ ...partida, jugadores: js }, [actual.carta.id]));
  }

  function romperRegla() {
    if (!rota) return;
    const cobrados = cobrar(jugadores, quienRompio, rota.tragos);
    setAvisos(avisosDePenitencia(jugadores, cobrados));
    onCambio({ ...partida, jugadores: cobrados });
    setRota(null);
    setQuienRompio([]);
  }

  const aviso = avisos[0];
  const cerrarAviso = () => setAvisos(avisos.slice(1));

  return (
    <main className="pantalla juego">
      <header className="barra">
        <div className="turno">
          <span className="ronda">Ronda {partida.ronda}</span>
          <ChipNivel n={partida.nivelActual} />
        </div>
        <button className="menu" onClick={() => setMenu(true)} aria-label="Marcador y opciones">Marcador</button>
      </header>

      {partida.reglas.length > 0 && (
        <div className="reglas-activas">
          {partida.reglas.map((r) => (
            <div key={r.cartaId} className="regla">
              <span className="regla-txt">📜 <em>Hasta la ronda {r.hastaRonda}:</em> {r.texto}</span>
              <button className="chip mini" onClick={() => setRota(r)}>La rompieron</button>
            </div>
          ))}
        </div>
      )}

      {!actual ? (
        <div className="contenido centro">
          <p className="intro">No quedan cartas con estos límites, modos y nivel.</p>
          <div className="acciones">
            <button className="btn" onClick={() => setMenu(true)}>Cambiar el nivel</button>
            <button className="btn sec" onClick={onTerminar}>Terminar la partida</button>
          </div>
        </div>
      ) : fase.t === "confesion" ? (
        <Confesion fase={fase} partida={partida} setFase={setFase} />
      ) : (
        <>
          <div className="contenido">
            <p className="de-quien">
              {MODOS_DE_GRUPO.includes(actual.carta.modo) ? <>Lee <b>{jugador.nombre}</b>, para todo el mundo</> : <>Turno de <b>{jugador.nombre}</b></>}
            </p>
            {fase.t === "revelar" && (
              <div className="revelado">
                <b>{fase.si} de {jugadores.length}</b> dijeron que SÍ.
                {fase.si > jugadores.length / 2 ? " La mayoría. ¡Todo el mundo toma!" : " Se salvaron… por ahora."}
              </div>
            )}
            <article key={actual.carta.id + partida.cartasJugadas} className={`carta n${actual.carta.nivel}`}>
              <div className="carta-top">
                <span>{MODOS[actual.carta.modo].emoji} {MODOS[actual.carta.modo].nombre}</span>
                <span>{textoTragos(actual.carta.tragos)}</span>
              </div>
              <p className="carta-txt">{actual.texto}</p>
              <p className="carta-regla">
                {MODOS[actual.carta.modo].regla
                  .replace("{tragos}", textoTragos(actual.carta.tragos))
                  .replace("{rondas}", String(actual.carta.rondas ?? ""))
                  .replace("{jugador}", jugador.nombre)}
              </p>
            </article>
          </div>
          <footer className="pie-acciones">
            <Acciones partida={partida} fase={fase} quien={quien} setQuien={setQuien} nombre={nombre}
              resolver={resolver} comodin={comodin} setFase={setFase}
              otroDijoQueNo={() => onCambio(conCarta(partida, [actual.carta.id]))} />
          </footer>
        </>
      )}

      {aviso?.t === "penitencias" && (
        <Hoja titulo="Penitencia" onCerrar={cerrarAviso}>
          {aviso.lista.map((x) => <p key={x.nombre}><b>{x.nombre}</b> no toma, así que le toca: {x.texto}</p>)}
          <button className="btn" onClick={cerrarAviso}>Hecho</button>
        </Hoja>
      )}
      {aviso?.t === "agua" && (
        <Hoja titulo="💧 Pausa de agua" onCerrar={cerrarAviso}>
          <p>Todo el mundo se toma un vaso de agua. El teteo es largo y la resaca no perdona.</p>
          <button className="btn" onClick={cerrarAviso}>Ya, sigan</button>
        </Hoja>
      )}
      {aviso?.t === "nivel" && (
        <Hoja titulo="Subió el nivel" onCerrar={cerrarAviso}>
          <p className="grande"><ChipNivel n={aviso.n} /></p>
          <p>Las cartas se ponen más calientes desde ya.</p>
          <button className="btn" onClick={cerrarAviso}>¡Dale!</button>
        </Hoja>
      )}

      {rota && (
        <Hoja titulo="¿Quién rompió la regla?" onCerrar={() => setRota(null)}>
          <Selector opciones={jugadores} elegidos={quienRompio} onCambio={setQuienRompio} />
          <button className="btn" disabled={!quienRompio.length} onClick={romperRegla}>Que tomen {textoTragos(rota.tragos)}</button>
        </Hoja>
      )}

      {menu && (
        <Hoja titulo="Marcador" onCerrar={() => setMenu(false)}>
          <table className="marcador">
            <thead><tr><th>Jugador</th><th>Tragos</th><th>Penit.</th><th>Comod.</th></tr></thead>
            <tbody>
              {[...jugadores].sort((a, b) => b.tragos + b.penitencias - a.tragos - a.penitencias).map((j) => (
                <tr key={j.id}><td>{j.nombre}</td><td>{j.tragos}</td><td>{j.penitencias}</td><td>{j.comodines}</td></tr>
              ))}
            </tbody>
          </table>
          <h3>Nivel máximo</h3>
          <EscogerNivel valor={partida.ajustes.nivelMax} onCambio={(n) => {
            const ajustes = { ...partida.ajustes, nivelMax: n };
            onCambio({ ...partida, ajustes, nivelActual: nivelDeRonda(partida.ronda, ajustes) });
          }} />
          <div className="acciones">
            <button className="btn" onClick={() => setMenu(false)}>Seguir jugando</button>
            <button className="btn sec" onClick={onTerminar}>Terminar la partida</button>
          </div>
        </Hoja>
      )}
    </main>
  );
}

function Acciones({ partida, fase, quien, setQuien, nombre, resolver, comodin, setFase, otroDijoQueNo }: {
  partida: Partida;
  fase: Fase;
  quien: string[];
  setQuien: (x: string[]) => void;
  nombre: (id: string | null) => string;
  resolver: (ids: string[], tragos: number, extra?: Partial<Partida>) => void;
  comodin: () => void;
  setFase: (f: Fase) => void;
  otroDijoQueNo: () => void;
}) {
  const t = partida.actual!;
  const { carta } = t;
  const jugador = partida.jugadores[partida.turno];
  const todos = partida.jugadores;
  const lista = (ids: string[]) => ids.map(nombre).join(", ");
  const extras = (
    <div className="extras">
      {jugador.comodines > 0 && <button className="enlace" onClick={comodin}>Usar comodín ({jugador.comodines})</button>}
      {t.otroId && <button className="enlace" onClick={otroDijoQueNo}>{nombre(t.otroId)} dijo que no</button>}
    </div>
  );

  switch (carta.modo) {
    case "verdad":
    case "reto":
      return (
        <>
          <div className="dos">
            <button className="btn" onClick={() => resolver([], 0)}>{carta.modo === "verdad" ? "Respondió" : "Lo hizo"}</button>
            <button className="btn malo" onClick={() => resolver([jugador.id], carta.tragos)}>Toma {textoTragos(carta.tragos)}</button>
          </div>
          {extras}
        </>
      );
    case "regla":
      return (
        <button className="btn" onClick={() => resolver([], 0, {
          reglas: [...partida.reglas, { cartaId: carta.id, texto: t.texto, tragos: carta.tragos, hastaRonda: partida.ronda + (carta.rondas ?? 3) }],
        })}>Activar la regla</button>
      );
    case "confesionario":
      if (fase.t === "revelar") {
        const mayoria = fase.si > todos.length / 2;
        return mayoria
          ? <button className="btn malo" onClick={() => resolver(todos.map((j) => j.id), carta.tragos)}>Todos toman {textoTragos(carta.tragos)}</button>
          : <button className="btn" onClick={() => resolver([], 0)}>Siguiente</button>;
      }
      return <button className="btn" onClick={() => setFase({ t: "confesion", i: 0, visto: false, si: 0 })}>Empezar el confesionario</button>;
    default: {
      const opciones = carta.modo === "duelo" ? [t.jugadorId, t.otroId!]
        : carta.modo === "pareja" ? [t.jugadorId, t.parejaId!]
        : todos.map((j) => j.id);
      const pregunta = carta.modo === "yo_nunca" ? "¿Quién lo ha hecho? Toquen sus nombres."
        : carta.modo === "mas_probable" ? "A la cuenta de 3, todo el mundo señala. ¿Quién sacó más votos?"
        : carta.modo === "duelo" ? "¿Quién perdió?"
        : "¿Quién toma?";
      const unico = carta.modo === "duelo";
      return (
        <>
          <p className="pregunta">{pregunta}</p>
          <Selector opciones={opciones.map((id) => ({ id, nombre: nombre(id) }))} elegidos={quien} onCambio={setQuien} multiple={!unico} />
          <button className={quien.length ? "btn malo" : "btn"} disabled={unico && !quien.length || carta.modo === "mas_probable" && !quien.length}
            onClick={() => resolver(quien, carta.tragos)}>
            {quien.length ? `Toma${quien.length > 1 ? "n" : ""} ${textoTragos(carta.tragos)}: ${lista(quien)}` : carta.modo === "yo_nunca" ? "Nadie lo ha hecho 😇" : "Nadie toma"}
          </button>
          {carta.modo === "pareja" && extras}
        </>
      );
    }
  }
}

/** Confesionario: el celular pasa de mano en mano y cada quien responde en secreto. */
function Confesion({ fase, partida, setFase }: {
  fase: Extract<Fase, { t: "confesion" }>;
  partida: Partida;
  setFase: (f: Fase) => void;
}) {
  const j = partida.jugadores[fase.i];
  const responder = (si: boolean) => {
    const total = fase.si + (si ? 1 : 0);
    if (fase.i + 1 < partida.jugadores.length) setFase({ t: "confesion", i: fase.i + 1, visto: false, si: total });
    else setFase({ t: "revelar", si: total });
  };
  if (!fase.visto) {
    return <Tapa nombre={j.nombre} texto="Vas a responder en secreto. Nadie va a saber qué dijiste."
      onListo={() => setFase({ ...fase, visto: true })} />;
  }
  return (
    <div className="contenido centro confesion">
      <p className="de-quien">🤫 {j.nombre}, responde en secreto</p>
      <p className="carta-txt claro">{partida.actual!.texto}</p>
      <div className="dos">
        <button className="btn" onClick={() => responder(true)}>SÍ</button>
        <button className="btn" onClick={() => responder(false)}>NO</button>
      </div>
      <p className="nota">{fase.i + 1} de {partida.jugadores.length}</p>
    </div>
  );
}
