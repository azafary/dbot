import { useState } from "react";
import { CartaVista, DeQuien, ReglasActivas } from "../../componentes";
import { textoTragos } from "../../engine";
import { controlaTurno, RESPUESTAS_SECRETAS } from "../../sala/logica";
import type { Sala } from "../../sala/sala";
import type { EstadoSala } from "../../sala/tipos";
import type { Jugador, ReglaActiva } from "../../tipos";
import { Hoja, Selector, Tapa } from "../../ui";
import { SinAnfitrion } from "./SalaPantalla";

export function JuegoSala({ sala, e, onSalir }: { sala: Sala; e: EstadoSala; onSalir: () => void }) {
  const p = e.partida!;
  const t = p.actual;
  const anfitrion = sala.rol === "anfitrion";
  const jugador = p.jugadores[p.turno];
  // Los avisos que ya estaban cuando este celular entró no se vuelven a mostrar.
  const [vistos, setVistos] = useState(() => new Set(e.avisos.map((a) => a.id)));
  const [menu, setMenu] = useState(false);
  const [rota, setRota] = useState<ReglaActiva | null>(null);
  const [quienRompio, setQuienRompio] = useState<string[]>([]);
  const aviso = e.avisos.find((a) => !vistos.has(a.id));
  const cerrarAviso = () => aviso && setVistos(new Set([...vistos, aviso.id]));

  return (
    <main className="pantalla juego">
      <header className="barra">
        <span className="ronda">Sala {e.codigo} · Ronda {p.ronda}</span>
        <button className="menu" onClick={() => setMenu(true)} aria-label="Marcador y opciones">Marcador</button>
      </header>
      <SinAnfitrion sala={sala} />
      <SoyYo sala={sala} e={e} />
      <ReglasActivas reglas={p.reglas} onRomper={setRota} />

      {!t ? (
        <div className="contenido centro">
          <p className="intro">No quedan cartas que se puedan jugar con estos jugadores y estos límites.</p>
          {anfitrion && <button className="btn sec" onClick={() => void sala.hacer({ t: "terminar" })}>Terminar la partida</button>}
        </div>
      ) : (
        <>
          <div className="contenido">
            <DeQuien turno={t} nombre={jugador.nombre} />
            {e.resultado && (
              <div className="revelado">
                <b>{e.resultado.titulo}</b>
                {e.resultado.detalle.map((d) => <p key={d} className="detalle">{d}</p>)}
              </div>
            )}
            <CartaVista key={t.carta.id + p.cartasJugadas} turno={t} nombre={jugador.nombre} />
          </div>
          <footer className="pie-acciones">
            <AccionesSala sala={sala} e={e} jugador={jugador} />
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
      {rota && (
        <Hoja titulo="¿Quién rompió la regla?" onCerrar={() => setRota(null)}>
          <Selector opciones={p.jugadores} elegidos={quienRompio} onCambio={setQuienRompio} />
          <button className="btn" disabled={!quienRompio.length} onClick={() => {
            void sala.hacer({ t: "romperRegla", cartaId: rota.cartaId, ids: quienRompio });
            setRota(null);
            setQuienRompio([]);
          }}>Que tomen {textoTragos(rota.tragos)}</button>
        </Hoja>
      )}
      {menu && (
        <Hoja titulo="Marcador" onCerrar={() => setMenu(false)}>
          <Marcador jugadores={p.jugadores} />
          <div className="acciones">
            <button className="btn" onClick={() => setMenu(false)}>Seguir jugando</button>
            {anfitrion && <button className="btn sec" onClick={() => { void sala.hacer({ t: "terminar" }); setMenu(false); }}>Terminar la partida</button>}
            {anfitrion && <button className="btn sec" onClick={() => { void sala.hacer({ t: "volverAlLobby" }); setMenu(false); }}>Volver a la sala de espera (para que entre más gente)</button>}
            <button className="enlace" onClick={onSalir}>{anfitrion ? "Cerrar la sala para todos" : "Salir de la sala"}</button>
          </div>
        </Hoja>
      )}
    </main>
  );
}

/** Un celular que todavía no maneja a nadie: puede quedarse con alguien que juega "sin cel". */
function SoyYo({ sala, e }: { sala: Sala; e: EstadoSala }) {
  const mios = e.jugadores.filter((j) => j.dispositivo === sala.dispositivo);
  const invitados = e.jugadores.filter((j) => j.invitado && j.dispositivo !== sala.dispositivo);
  if (mios.length || !invitados.length) return null;
  return (
    <div className="banner suave">
      <p>¿Estabas jugando en el celular de otra persona? Pásate a este:</p>
      <div className="chips">
        {invitados.map((j) => <button key={j.id} className="chip" onClick={() => void sala.hacer({ t: "reclamar", id: j.id })}>Soy {j.nombre}</button>)}
      </div>
    </div>
  );
}

function Marcador({ jugadores }: { jugadores: Jugador[] }) {
  return (
    <table className="marcador">
      <thead><tr><th>Jugador</th><th>Tragos</th><th>Penit.</th><th>Comod.</th></tr></thead>
      <tbody>
        {[...jugadores].sort((a, b) => b.tragos + b.penitencias - a.tragos - a.penitencias).map((j) => (
          <tr key={j.id}><td>{j.nombre}</td><td>{j.tragos}</td><td>{j.penitencias}</td><td>{j.comodines}</td></tr>
        ))}
      </tbody>
    </table>
  );
}

function AccionesSala({ sala, e, jugador }: { sala: Sala; e: EstadoSala; jugador: Jugador }) {
  const p = e.partida!;
  const t = p.actual!;
  const { carta } = t;
  const yo = sala.dispositivo;
  const controla = controlaTurno(e, yo);
  const [quien, setQuien] = useState<string[]>([]);
  const [tapa, setTapa] = useState<string | null>(null);
  const nombre = (id?: string) => p.jugadores.find((j) => j.id === id)?.nombre ?? "";
  const hacer = (a: Parameters<Sala["hacer"]>[0]) => { void sala.hacer(a); setQuien([]); };
  const esperando = (texto: string) => <p className="esperando">{texto}</p>;

  // 1) Ya hay resultado de una ronda: quien maneja el turno sigue.
  if (e.resultado) {
    return controla
      ? <button className="btn" onClick={() => hacer({ t: "siguiente" })}>{e.resultado.toman.length ? "Listo, ya tomaron" : "Siguiente"}</button>
      : esperando(`Esperando a que ${jugador.nombre} siga…`);
  }

  // 2) Carta de grupo: cada quien responde desde su celular.
  if (e.ronda) {
    const mios = e.jugadores.filter((j) => j.dispositivo === yo && p.jugadores.some((x) => x.id === j.id));
    const pendientes = mios.filter((j) => !(j.id in e.ronda!.respuestas));
    const secreto = RESPUESTAS_SECRETAS.includes(e.ronda.modo);
    const respondidas = Object.keys(e.ronda.respuestas).length;
    if (pendientes.length) {
      const j = pendientes[0];
      const marca = `${j.id}:${carta.id}:${p.cartasJugadas}`;
      if (mios.length > 1 && secreto && tapa !== marca) {
        return <Tapa nombre={j.nombre} texto="Vas a responder en secreto. Nadie va a saber qué dijiste." onListo={() => setTapa(marca)} />;
      }
      const responder = (valor: boolean | string) => hacer({ t: "responder", id: j.id, valor });
      if (e.ronda.modo === "mas_probable") {
        return (
          <>
            <p className="pregunta">{mios.length > 1 ? `${j.nombre}, ¿por quién votas?` : "¿Por quién votas? Nadie va a saber tu voto."}</p>
            <div className="chips centro-chips">
              {p.jugadores.filter((x) => x.id !== j.id).map((x) => (
                <button key={x.id} className="chip" onClick={() => responder(x.id)}>{x.nombre}</button>
              ))}
            </div>
          </>
        );
      }
      return (
        <>
          <p className="pregunta">
            {e.ronda.modo === "yo_nunca" ? `${j.nombre}, ¿tú lo has hecho?` : `🤫 ${j.nombre}, responde en secreto`}
          </p>
          <div className="dos">
            <button className="btn" onClick={() => responder(true)}>{e.ronda.modo === "yo_nunca" ? "Sí, lo he hecho" : "SÍ"}</button>
            <button className="btn" onClick={() => responder(false)}>{e.ronda.modo === "yo_nunca" ? "Nunca" : "NO"}</button>
          </div>
        </>
      );
    }
    return (
      <>
        {esperando(`Respondieron ${respondidas} de ${p.jugadores.length}. Esperando a los demás…`)}
        {controla && <button className="btn sec" onClick={() => hacer({ t: "cerrarRonda" })}>Cerrar ya con los que respondieron</button>}
      </>
    );
  }

  // 3) Cartas de un jugador: las maneja su celular (o el anfitrión).
  if (!controla) {
    const verbo = carta.modo === "verdad" ? "responda" : carta.modo === "regla" ? "active la regla" : "cumpla";
    return esperando(`Esperando a que ${jugador.nombre} ${verbo}…`);
  }
  const otros = [...new Set(Object.entries(t.involucrados).filter(([v]) => v !== "pareja").map(([, id]) => id))];
  const extras = (
    <div className="extras">
      {jugador.comodines > 0 && <button className="enlace" onClick={() => hacer({ t: "comodin" })}>Usar comodín ({jugador.comodines})</button>}
      {otros.length > 0 && <button className="enlace" onClick={() => hacer({ t: "rechazo" })}>{otros.length === 1 ? `${nombre(otros[0])} dijo que no` : "Alguien dijo que no"}</button>}
    </div>
  );
  if (carta.modo === "regla") return <button className="btn" onClick={() => hacer({ t: "activarRegla" })}>Activar la regla</button>;
  if (carta.modo === "verdad" || carta.modo === "reto") {
    return (
      <>
        <div className="dos">
          <button className="btn" onClick={() => hacer({ t: "resolver", ids: [] })}>{carta.modo === "verdad" ? "Respondió" : "Lo hizo"}</button>
          <button className="btn malo" onClick={() => hacer({ t: "resolver", ids: [jugador.id] })}>Toma {textoTragos(carta.tragos)}</button>
        </div>
        {extras}
      </>
    );
  }
  // Duelo y pareja: se escoge quién toma.
  const opciones = carta.modo === "duelo" ? [t.jugadorId, t.involucrados.otro!] : [t.jugadorId, t.involucrados.pareja!];
  const unico = carta.modo === "duelo";
  return (
    <>
      <p className="pregunta">{unico ? "¿Quién perdió?" : "¿Quién toma?"}</p>
      <Selector opciones={opciones.map((id) => ({ id, nombre: nombre(id) }))} elegidos={quien} onCambio={setQuien} multiple={!unico} />
      <button className={quien.length ? "btn malo" : "btn"} disabled={unico && !quien.length} onClick={() => hacer({ t: "resolver", ids: quien })}>
        {quien.length ? `Toma${quien.length > 1 ? "n" : ""} ${textoTragos(carta.tragos)}: ${quien.map(nombre).join(", ")}` : "Nadie toma"}
      </button>
      {extras}
    </>
  );
}
