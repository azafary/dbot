import { useEffect, useReducer, useState } from "react";
import { normalizarCodigo } from "../../sala/logica";
import { Sala, SIN_ANFITRION_MS } from "../../sala/sala";
import type { TipoJuego } from "../../tipos";
import { Final } from "../Final";
import { JuegoSala } from "./JuegoSala";
import { Lobby } from "./Lobby";

// Una sola sala viva por celular (fuera de React para que no se abran dos canales).
let actual: Sala | null | undefined;
function obtenerSala(): Sala | null {
  if (actual === undefined) actual = Sala.reanudar();
  return actual;
}

export function SalaPantalla({ onSalir }: { onSalir: () => void }) {
  const [sala, setSala] = useState<Sala | null>(obtenerSala);
  const [, refrescar] = useReducer((x: number) => x + 1, 0);
  useEffect(() => sala?.suscribir(refrescar), [sala]);
  // Revisa cada pocos segundos si el anfitrión sigue conectado.
  useEffect(() => { const t = setInterval(refrescar, 4000); return () => clearInterval(t); }, []);

  const usar = (s: Sala) => { actual = s; setSala(s); };
  const salir = () => { sala?.salir(); actual = null; setSala(null); onSalir(); };

  if (!sala) return <SalaInicio onCrear={async (tipo) => usar(await Sala.crear(tipo))} onUnirse={(c) => usar(Sala.unirse(c))} onAtras={onSalir} />;
  const e = sala.vista;
  if (!e) return <Buscando sala={sala} onSalir={salir} />;
  if (e.fase === "lobby") return <Lobby sala={sala} e={e} onSalir={salir} />;
  if (e.fase === "juego") return <JuegoSala sala={sala} e={e} onSalir={salir} />;
  return (
    <Final partida={e.partida!} onInicio={salir} textoSalir="Salir de la sala"
      onRevancha={sala.rol === "anfitrion" ? () => void sala.hacer({ t: "revancha" }) : undefined}
      nota={sala.rol === "invitado" ? "El anfitrión puede empezar la revancha desde su celular." : undefined} />
  );
}

function SalaInicio({ onCrear, onUnirse, onAtras }: { onCrear: (t: TipoJuego) => Promise<void>; onUnirse: (codigo: string) => void; onAtras: () => void }) {
  const [codigo, setCodigo] = useState(() => normalizarCodigo(new URLSearchParams(location.search).get("sala") ?? ""));
  const [creando, setCreando] = useState(false);
  const crear = async (t: TipoJuego) => { setCreando(true); try { await onCrear(t); } finally { setCreando(false); } };
  return (
    <main className="pantalla">
      <header className="barra"><button className="volver" onClick={onAtras} aria-label="Atrás">‹</button><h1>Jugar en sala</h1></header>
      <div className="contenido">
        <p className="intro">Cada quien juega desde su celular. Los que no tengan celular o lo tengan descargado se agregan desde el celular de otro.</p>
        <form className="unirse" onSubmit={(ev) => { ev.preventDefault(); if (codigo.length === 5) onUnirse(codigo); }}>
          <h2 className="sec">Unirme a una sala</h2>
          <div className="agregar">
            <input id="codigo" value={codigo} onChange={(ev) => setCodigo(normalizarCodigo(ev.target.value))} placeholder="Código de 5 letras"
              autoComplete="off" autoCapitalize="characters" aria-label="Código de la sala" className="codigo-input" />
            <button className="btn chico" disabled={codigo.length !== 5}>Entrar</button>
          </div>
        </form>
        <h2 className="sec">Crear una sala</h2>
        <div className="acciones ancho">
          <button className="btn tipo" disabled={creando} onClick={() => crear("fiesta")}>
            <b>Fiesta</b><span>Todo mezclado, cada uno con su celular</span>
          </button>
          <button className="btn tipo rosa" disabled={creando} onClick={() => crear("parejas")}>
            <b>Parejas</b><span>Solo cartas para parejas</span>
          </button>
        </div>
      </div>
    </main>
  );
}

function Buscando({ sala, onSalir }: { sala: Sala; onSalir: () => void }) {
  const [desde] = useState(Date.now);
  const tarde = Date.now() - desde > 8000;
  return (
    <main className="pantalla centro portada">
      <p className="tapa-sup">Sala</p>
      <p className="tapa-nombre">{sala.codigo}</p>
      <SinAnfitrion sala={sala} />
      {tarde ? (
        <>
          <p className="aviso">No encontramos esa sala. Revisa el código, o pídele al anfitrión que tenga el juego abierto en su celular.</p>
          <div className="acciones">
            <button className="btn" onClick={() => void sala.hacer({ t: "hola" })}>Intentar otra vez</button>
            <button className="btn sec" onClick={onSalir}>Salir</button>
          </div>
        </>
      ) : <p className="aviso">Buscando la sala…</p>}
    </main>
  );
}

/** Aviso cuando no hay conexión con el servidor de salas, o el anfitrión lleva rato sin dar señales. */
export function SinAnfitrion({ sala }: { sala: Sala }) {
  if (!sala.conectado && Date.now() - sala.abiertaEn > 8000) {
    return (
      <p className="banner">
        No hay conexión con el servidor de salas. Revisa tu internet. Si estás en la vista previa dentro de Claude, ahí las salas no funcionan:
        abre el juego en <a href="https://teteo-nu.vercel.app">teteo-nu.vercel.app</a>.
      </p>
    );
  }
  if (sala.rol === "anfitrion" || Date.now() - sala.ultimoEstado < SIN_ANFITRION_MS) return null;
  return <p className="banner">Sin conexión con el anfitrión. Que abra el juego en su celular; esto sigue solo cuando vuelva.</p>;
}
