import { useState } from "react";
import { emparejar, nuevoJugador, todosEmparejados } from "../engine";
import { nuevoId } from "../estado";
import type { Jugador, TipoJuego } from "../tipos";

export function Jugadores({ tipo, jugadores, onCambio, onSeguir, onAtras }: {
  tipo: TipoJuego;
  jugadores: Jugador[];
  onCambio: (j: Jugador[]) => void;
  onSeguir: () => void;
  onAtras: () => void;
}) {
  const [nombre, setNombre] = useState("");
  const repetido = jugadores.some((j) => j.nombre.toLowerCase() === nombre.trim().toLowerCase());
  const parejas = tipo === "parejas";

  function agregar(e: React.FormEvent) {
    e.preventDefault();
    if (!nombre.trim() || repetido) return;
    onCambio([...jugadores, nuevoJugador(nombre, nuevoId())]);
    setNombre("");
  }
  const quitar = (id: string) => onCambio(emparejar(jugadores, id, null).filter((j) => j.id !== id));
  const cambiar = (id: string, cambio: Partial<Jugador>) => onCambio(jugadores.map((j) => (j.id === id ? { ...j, ...cambio } : j)));
  function subir(i: number) {
    if (i === 0) return;
    const js = [...jugadores];
    [js[i - 1], js[i]] = [js[i], js[i - 1]];
    onCambio(js);
  }

  const listo = parejas ? todosEmparejados(jugadores) : jugadores.length >= 2;
  const falta = jugadores.length < 2 ? "Faltan jugadores" : "Cada persona necesita su pareja";

  return (
    <main className="pantalla">
      <header className="barra"><button className="volver" onClick={onAtras} aria-label="Atrás">‹</button><h1>{parejas ? "¿Qué parejas juegan?" : "¿Quiénes juegan?"}</h1></header>
      <div className="contenido">
        <p className="intro">
          {parejas
            ? "Pongan los nombres y escojan quién es pareja de quién."
            : <>Siéntense en círculo y pongan los nombres <b>en el orden en que están sentados</b>. Así el juego sabe quién está a tu derecha, a tu izquierda y al frente.</>}
        </p>
        <form className="agregar" onSubmit={agregar}>
          <input id="nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Nombre" maxLength={16} autoComplete="off" aria-label="Nombre del jugador" />
          <button className="btn chico" disabled={!nombre.trim() || repetido}>Agregar</button>
        </form>
        {repetido && <p className="nota">Ya hay alguien con ese nombre.</p>}
        <ol className="lista">
          {jugadores.map((j, i) => (
            <li key={j.id} className="jug">
              <div className="jug-fila">
                <b><span className="puesto">{i + 1}</span>{j.nombre}</b>
                <span className="jug-botones">
                  {!parejas && i > 0 && <button className="quitar" onClick={() => subir(i)} aria-label={`Subir a ${j.nombre}`}>Subir</button>}
                  <button className="quitar" onClick={() => quitar(j.id)} aria-label={`Quitar a ${j.nombre}`}>Quitar</button>
                </span>
              </div>
              <label className="switch">
                <input type="checkbox" checked={!j.toma} onChange={(e) => cambiar(j.id, { toma: !e.target.checked })} />
                <span>No toma alcohol o maneja</span>
              </label>
              {parejas && jugadores.length > 1 && (
                <div className="jug-fila">
                  <label htmlFor={`par-${j.id}`}>Su pareja:</label>
                  <select id={`par-${j.id}`} value={j.parejaId ?? ""} onChange={(e) => onCambio(emparejar(jugadores, j.id, e.target.value || null))}>
                    <option value="">Nadie</option>
                    {jugadores.filter((x) => x.id !== j.id).map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
                  </select>
                </div>
              )}
            </li>
          ))}
        </ol>
        {jugadores.length === 0 && <p className="vacio">{parejas ? "Agrega por lo menos una pareja." : "Agrega por lo menos 2 personas. Mientras más, mejor."}</p>}
      </div>
      <footer className="pie-acciones">
        <button className="btn" disabled={!listo} onClick={onSeguir}>{listo ? `Seguir con ${jugadores.length}` : falta}</button>
      </footer>
    </main>
  );
}
