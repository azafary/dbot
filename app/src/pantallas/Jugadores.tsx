import { useState } from "react";
import { emparejar, nuevoJugador } from "../engine";
import { nuevoId } from "../estado";
import type { Jugador } from "../tipos";

export function Jugadores({ jugadores, onCambio, onSeguir, onAtras }: {
  jugadores: Jugador[];
  onCambio: (j: Jugador[]) => void;
  onSeguir: () => void;
  onAtras: () => void;
}) {
  const [nombre, setNombre] = useState("");
  const repetido = jugadores.some((j) => j.nombre.toLowerCase() === nombre.trim().toLowerCase());

  function agregar(e: React.FormEvent) {
    e.preventDefault();
    if (!nombre.trim() || repetido) return;
    onCambio([...jugadores, nuevoJugador(nombre, nuevoId())]);
    setNombre("");
  }
  const quitar = (id: string) => onCambio(emparejar(jugadores, id, null).filter((j) => j.id !== id));
  const cambiar = (id: string, cambio: Partial<Jugador>) => onCambio(jugadores.map((j) => (j.id === id ? { ...j, ...cambio } : j)));

  return (
    <main className="pantalla">
      <header className="barra"><button className="volver" onClick={onAtras} aria-label="Atrás">‹</button><h1>¿Quiénes juegan?</h1></header>
      <div className="contenido">
        <form className="agregar" onSubmit={agregar}>
          <input id="nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Nombre" maxLength={16} autoComplete="off" aria-label="Nombre del jugador" />
          <button className="btn chico" disabled={!nombre.trim() || repetido}>Agregar</button>
        </form>
        {repetido && <p className="nota">Ya hay alguien con ese nombre.</p>}
        <ul className="lista">
          {jugadores.map((j) => (
            <li key={j.id} className="jug">
              <div className="jug-fila">
                <b>{j.nombre}</b>
                <button className="quitar" onClick={() => quitar(j.id)} aria-label={`Quitar a ${j.nombre}`}>Quitar</button>
              </div>
              <div className="jug-fila">
                <label className="switch">
                  <input type="checkbox" checked={!j.toma} onChange={(e) => cambiar(j.id, { toma: !e.target.checked })} />
                  <span>No toma alcohol o maneja</span>
                </label>
              </div>
              {jugadores.length > 1 && (
                <div className="jug-fila">
                  <label htmlFor={`par-${j.id}`}>Su pareja en la sala:</label>
                  <select id={`par-${j.id}`} value={j.parejaId ?? ""} onChange={(e) => onCambio(emparejar(jugadores, j.id, e.target.value || null))}>
                    <option value="">Nadie</option>
                    {jugadores.filter((x) => x.id !== j.id).map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
                  </select>
                </div>
              )}
            </li>
          ))}
        </ul>
        {jugadores.length === 0 && <p className="vacio">Agrega por lo menos 2 personas. Mientras más, mejor.</p>}
      </div>
      <footer className="pie-acciones">
        <button className="btn" disabled={jugadores.length < 2} onClick={onSeguir}>
          {jugadores.length < 2 ? "Faltan jugadores" : `Seguir con ${jugadores.length}`}
        </button>
      </footer>
    </main>
  );
}
