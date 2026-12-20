import qrcode from "qrcode-generator";
import { useMemo, useState } from "react";
import { ElegirLimites } from "../../componentes";
import { nuevoId } from "../../estado";
import { guardar, leer } from "../../sala/almacen";
import { porQueNoEmpieza } from "../../sala/logica";
import type { Sala } from "../../sala/sala";
import type { EstadoSala, JugadorSala } from "../../sala/tipos";
import { borradores, EditorPreguntas, soloLlenas, textoListo, type Borrador } from "../EditorPreguntas";
import type { Etiqueta, Sexo } from "../../tipos";
import { ElegirSexo, Hoja, NOMBRE_SEXO, POR_QUE_SEXO, Tapa } from "../../ui";
import { SinAnfitrion } from "./SalaPantalla";

export function enlaceSala(codigo: string): string {
  return `${location.origin}${location.pathname}?sala=${codigo}`;
}

export function Lobby({ sala, e, onSalir }: { sala: Sala; e: EstadoSala; onSalir: () => void }) {
  const yo = sala.dispositivo;
  const anfitrion = sala.rol === "anfitrion";
  const mios = e.jugadores.filter((j) => j.dispositivo === yo);
  const [form, setForm] = useState<null | { invitado: boolean }>(null);
  const [limitesDe, setLimitesDe] = useState<string | null>(null);
  const [preguntasDe, setPreguntasDe] = useState<string | null>(null);
  const [copiado, setCopiado] = useState<string | null>(null);
  const [salir, setSalir] = useState(false);
  const enlace = enlaceSala(e.codigo);
  const qr = useMemo(() => {
    const q = qrcode(0, "M");
    q.addData(enlace);
    q.make();
    return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  }, [enlace]);

  const formulario = form ?? (mios.length === 0 ? { invitado: false } : null);
  const nombreDispositivo = (d: string) => e.jugadores.find((j) => j.dispositivo === d && !j.invitado)?.nombre ?? "otro";
  const editando = limitesDe ? e.jugadores.find((j) => j.id === limitesDe && j.dispositivo === yo) : undefined;
  const motivo = porQueNoEmpieza(e);

  async function copiar() {
    try { await navigator.clipboard.writeText(enlace); setCopiado("¡Link copiado!"); }
    catch { setCopiado(enlace); }
  }

  const escribiendo = preguntasDe ? e.jugadores.find((j) => j.id === preguntasDe && j.dispositivo === yo) : undefined;
  const totalPreguntas = Object.values(e.preguntas ?? {}).reduce((n, ps) => n + ps.length, 0);

  if (escribiendo) {
    return <PreguntasDe jugador={escribiendo} conTapa={mios.length > 1 || escribiendo.invitado}
      onListo={(preguntas) => { void sala.hacer({ t: "preguntas", id: escribiendo.id, preguntas }); setPreguntasDe(null); }}
      onCancelar={() => setPreguntasDe(null)} />;
  }

  if (editando) {
    return <LimitesDe jugador={editando} conTapa={mios.length > 1 || editando.invitado}
      onListo={(limites) => { void sala.hacer({ t: "limites", id: editando.id, limites }); setLimitesDe(null); }}
      onCancelar={() => setLimitesDe(null)} />;
  }

  return (
    <main className="pantalla">
      <header className="barra">
        <h1>{e.tipo === "parejas" ? "Sala de parejas" : "Sala de fiesta"}</h1>
        <button className="menu" onClick={() => setSalir(true)}>Salir</button>
      </header>
      <div className="contenido">
        <SinAnfitrion sala={sala} />
        <section className="sala-codigo">
          <div>
            <p className="nota">Código de la sala</p>
            <p className="codigo" aria-label={`Código ${e.codigo.split("").join(" ")}`}>{e.codigo}</p>
            <button className="enlace" onClick={copiar}>Copiar el link para invitar</button>
            {copiado && <p className="nota romper">{copiado}</p>}
          </div>
          {anfitrion && <div className="qr" role="img" aria-label="Código QR para entrar a la sala" dangerouslySetInnerHTML={{ __html: qr }} />}
        </section>

        <h2 className="sec">En este celular</h2>
        {mios.map((j) => (
          <div key={j.id} className="jug">
            <div className="jug-fila">
              <b>{j.nombre}{j.invitado && <span className="etiqueta">sin cel</span>}</b>
              <button className="quitar" onClick={() => void sala.hacer({ t: "quitar", id: j.id })}>Quitar</button>
            </div>
            <div className={j.sexo ? "" : "falta-sexo"}>
              <ElegirSexo sexo={j.sexo ?? null} nombre={j.nombre} onCambio={(sexo) => void sala.hacer({ t: "sexo", id: j.id, sexo })} />
            </div>
            <label className="switch">
              <input type="checkbox" checked={!j.toma} onChange={(ev) => void sala.hacer({ t: "toma", id: j.id, toma: !ev.target.checked })} />
              <span>No toma alcohol o maneja</span>
            </label>
            {j.listo
              ? <p className="ok-linea">✓ Límites puestos <button className="enlace" onClick={() => setLimitesDe(j.id)}>Cambiar</button></p>
              : <button className="btn chico" onClick={() => setLimitesDe(j.id)}>Poner mis límites secretos</button>}
            {(e.preguntas?.[j.id]?.length ?? 0) > 0
              ? <p className="ok-linea">✓ {e.preguntas[j.id].length} {e.preguntas[j.id].length === 1 ? "pregunta propia" : "preguntas propias"} <button className="enlace" onClick={() => setPreguntasDe(j.id)}>Cambiar</button></p>
              : <button className="btn chico sec" onClick={() => setPreguntasDe(j.id)}>Agregar mis preguntas (opcional)</button>}
          </div>
        ))}
        {formulario ? (
          <AgregarJugador invitado={formulario.invitado} primero={mios.length === 0} nombres={e.jugadores.map((j) => j.nombre)}
            onCancelar={mios.length ? () => setForm(null) : undefined}
            onAgregar={(nombre, toma, sexo) => {
              const id = nuevoId();
              void sala.hacer({ t: "agregar", id, nombre, toma, sexo, invitado: formulario.invitado });
              setForm(null);
              setLimitesDe(id);
            }} />
        ) : (
          <button className="btn sec" onClick={() => setForm({ invitado: true })}>Agregar a alguien sin celular</button>
        )}

        <h2 className="sec">Jugadores, en orden de asiento</h2>
        {totalPreguntas > 0 && <p className="nota">✍️ El grupo escribió {totalPreguntas} {totalPreguntas === 1 ? "pregunta propia" : "preguntas propias"} para esta partida. Nadie sabe quién escribió cuál.</p>}
        {e.tipo === "fiesta" && <p className="nota">Siéntense en círculo en este orden: el siguiente de la lista es el de tu derecha. Si pueden, alternen hombre y mujer.{anfitrion ? " Tú puedes cambiar el orden." : ""}</p>}
        <ol className="lista">
          {e.jugadores.map((j, i) => (
            <FilaJugador key={j.id} j={j} i={i} e={e} yo={yo} anfitrion={anfitrion} sala={sala} enCelDe={nombreDispositivo(j.dispositivo)} />
          ))}
        </ol>
        {e.jugadores.length === 0 && <p className="vacio">Todavía no hay nadie. Compartan el código.</p>}
      </div>
      <footer className="pie-acciones">
        {anfitrion ? (
          <>
            <div className="chips centro-chips">
              {(["fiesta", "parejas"] as const).map((t) => (
                <button key={t} className="chip" aria-pressed={e.tipo === t} onClick={() => void sala.hacer({ t: "tipo", tipo: t })}>{t === "fiesta" ? "Fiesta" : "Parejas"}</button>
              ))}
            </div>
            <button className="btn" disabled={!!motivo} onClick={() => void sala.hacer({ t: "empezar" })}>{motivo ?? `¡Empezar con ${e.jugadores.length}!`}</button>
          </>
        ) : (
          <p className="esperando">{motivo ? `${motivo}…` : "Esperando a que el anfitrión empiece…"}</p>
        )}
      </footer>
      {salir && (
        <Hoja titulo="¿Salir de la sala?" onCerrar={() => setSalir(false)}>
          <p>{anfitrion ? "Tú eres el anfitrión: si sales, la sala se cierra para todo el mundo." : "Puedes volver a entrar con el mismo código."}</p>
          <div className="acciones">
            <button className="btn malo" onClick={onSalir}>Salir</button>
            <button className="btn sec" onClick={() => setSalir(false)}>Quedarme</button>
          </div>
        </Hoja>
      )}
    </main>
  );
}

function FilaJugador({ j, i, e, yo, anfitrion, sala, enCelDe }: {
  j: JugadorSala; i: number; e: EstadoSala; yo: string; anfitrion: boolean; sala: Sala; enCelDe: string;
}) {
  const mio = j.dispositivo === yo;
  return (
    <li className="jug">
      <div className="jug-fila">
        <b><span className="puesto">{i + 1}</span>{j.nombre}{j.sexo && <span className="etiqueta">{NOMBRE_SEXO[j.sexo]}</span>}</b>
        <span className="estado-jug">{!j.sexo ? "falta hombre o mujer" : j.listo ? "✓ listo" : "poniendo límites…"}</span>
      </div>
      {!j.sexo && anfitrion && !mio && (
        <div className="falta-sexo"><ElegirSexo sexo={null} nombre={j.nombre} onCambio={(sexo) => void sala.hacer({ t: "sexo", id: j.id, sexo })} /></div>
      )}
      {j.invitado && <p className="nota sin-margen">Sin cel: juega en el celular de {enCelDe}</p>}
      <div className="jug-botones">
        {anfitrion && i > 0 && <button className="quitar" onClick={() => void sala.hacer({ t: "subir", id: j.id })} aria-label={`Subir a ${j.nombre}`}>Subir</button>}
        {anfitrion && !mio && <button className="quitar" onClick={() => void sala.hacer({ t: "quitar", id: j.id })} aria-label={`Quitar a ${j.nombre}`}>Quitar</button>}
        {j.invitado && !mio && <button className="quitar" onClick={() => void sala.hacer({ t: "reclamar", id: j.id })}>Soy {j.nombre}: pasarme a este cel</button>}
      </div>
      {e.tipo === "parejas" && (anfitrion || mio) && (
        <div className="jug-fila">
          <label htmlFor={`par-${j.id}`}>Su pareja:</label>
          <select id={`par-${j.id}`} value={j.parejaId ?? ""} onChange={(ev) => void sala.hacer({ t: "pareja", id: j.id, parejaId: ev.target.value || null })}>
            <option value="">Nadie</option>
            {e.jugadores.filter((x) => x.id !== j.id).map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
          </select>
        </div>
      )}
      {e.tipo === "parejas" && !(anfitrion || mio) && j.parejaId && (
        <p className="nota sin-margen">Pareja de {e.jugadores.find((x) => x.id === j.parejaId)?.nombre}</p>
      )}
    </li>
  );
}

function AgregarJugador({ invitado, primero, nombres, onAgregar, onCancelar }: {
  invitado: boolean; primero: boolean; nombres: string[];
  onAgregar: (nombre: string, toma: boolean, sexo: Sexo) => void; onCancelar?: () => void;
}) {
  const [nombre, setNombre] = useState("");
  const [noToma, setNoToma] = useState(false);
  const [sexo, setSexo] = useState<Sexo | null>(null);
  const repetido = nombres.some((n) => n.toLowerCase() === nombre.trim().toLowerCase());
  const listo = !!nombre.trim() && !repetido && !!sexo;
  return (
    <form className="jug" onSubmit={(ev) => { ev.preventDefault(); if (listo) onAgregar(nombre, !noToma, sexo!); }}>
      <label htmlFor="nombre-sala"><b>{primero ? "¿Cómo te llamas?" : invitado ? "Nombre de quien no tiene celular" : "Nombre"}</b></label>
      {invitado && <p className="nota sin-margen">Va a jugar desde este celular: cuando le toque votar en secreto, se lo pasan.</p>}
      <input id="nombre-sala" value={nombre} onChange={(ev) => setNombre(ev.target.value)} maxLength={16} autoComplete="off" placeholder="Nombre" />
      {repetido && <p className="nota sin-margen">Ya hay alguien con ese nombre.</p>}
      <ElegirSexo sexo={sexo} nombre={nombre.trim() || "esta persona"} onCambio={setSexo} />
      <p className="nota sin-margen">{POR_QUE_SEXO}</p>
      <label className="switch">
        <input type="checkbox" checked={noToma} onChange={(ev) => setNoToma(ev.target.checked)} />
        <span>No toma alcohol o maneja</span>
      </label>
      <div className="dos">
        <button className="btn chico" disabled={!listo}>{!sexo && nombre.trim() ? "¿Hombre o mujer?" : primero ? "Entrar" : "Agregar"}</button>
        {onCancelar && <button type="button" className="btn chico sec" onClick={onCancelar}>Cancelar</button>}
      </div>
    </form>
  );
}

function LimitesDe({ jugador, conTapa, onListo, onCancelar }: {
  jugador: JugadorSala; conTapa: boolean; onListo: (l: Etiqueta[]) => void; onCancelar: () => void;
}) {
  const clave = `teteo-limites-${jugador.id}`;
  const [limites, setLimites] = useState<Etiqueta[]>(() => leer<Etiqueta[]>(clave) ?? []);
  const [visto, setVisto] = useState(!conTapa);
  return (
    <main className="pantalla">
      <header className="barra"><button className="volver" onClick={onCancelar} aria-label="Atrás">‹</button><h1>Límites secretos</h1></header>
      {!visto ? (
        <Tapa nombre={jugador.nombre} texto="Vas a marcar en secreto lo que no quieres que te toque. Nadie más lo va a ver." onListo={() => setVisto(true)} />
      ) : (
        <>
          <div className="contenido">
            <p className="intro">{jugador.nombre}, aquí sale de todo mezclado, de lo más suave a lo más caliente. Toca lo que <b>no</b> quieres que te salga: el juego no te va a sacar esas cartas ni te va a escoger para ellas.</p>
            <ElegirLimites limites={limites} onCambio={setLimites} />
            <p className="nota">Tus límites viajan cifrados: solo el celular del anfitrión los recibe, y nunca se muestran.</p>
          </div>
          <footer className="pie-acciones">
            <button className="btn" onClick={() => { guardar(clave, limites); onListo(limites); }}>
              {limites.length ? `Listo (${limites.length} límites)` : "Listo, sin límites"}
            </button>
          </footer>
        </>
      )}
    </main>
  );
}

/** Hasta 3 preguntas o retos propios para esta partida. Van cifrados al anfitrión y salen sin decir quién los escribió. */
function PreguntasDe({ jugador, conTapa, onListo, onCancelar }: {
  jugador: JugadorSala; conTapa: boolean; onListo: (p: Borrador[]) => void; onCancelar: () => void;
}) {
  const clave = `teteo-preguntas-${jugador.id}`;
  const [lista, setLista] = useState<Borrador[]>(() => borradores(leer<Borrador[]>(clave) ?? []));
  const [visto, setVisto] = useState(!conTapa);
  return (
    <main className="pantalla">
      <header className="barra"><button className="volver" onClick={onCancelar} aria-label="Atrás">‹</button><h1>Tus preguntas</h1></header>
      {!visto ? (
        <Tapa nombre={jugador.nombre} texto="Vas a escribir tus preguntas en secreto. Nadie va a saber que fueron tuyas." onListo={() => setVisto(true)} />
      ) : (
        <>
          <div className="contenido"><EditorPreguntas nombre={jugador.nombre} lista={lista} onCambio={setLista} /></div>
          <footer className="pie-acciones">
            <button className="btn" onClick={() => { const llenas = soloLlenas(lista); guardar(clave, llenas); onListo(llenas); }}>{textoListo(lista)}</button>
          </footer>
        </>
      )}
    </main>
  );
}
