import { useState } from "react";
import { emparejar, faltaSexo, nuevoJugador, todosEmparejados } from "../engine";
import { nuevoId } from "../estado";
import type { Jugador, Sexo, TipoJuego } from "../tipos";
import { ElegirSexo, NOMBRE_SEXO, POR_QUE_SEXO } from "../ui";

export function Jugadores({ tipo, jugadores, onCambio, onSeguir, onAtras }: {
  tipo: TipoJuego;
  jugadores: Jugador[];
  onCambio: (j: Jugador[]) => void;
  onSeguir: () => void;
  onAtras: () => void;
}) {
  const [nombre, setNombre] = useState("");
  const [pista, setPista] = useState(false);
  const repetido = jugadores.some((j) => j.nombre.toLowerCase() === nombre.trim().toLowerCase());
  const parejas = tipo === "parejas";
  const sePuede = !!nombre.trim() && !repetido;

  function agregar(sexo: Sexo) {
    if (!sePuede) return;
    onCambio([...jugadores, nuevoJugador(nombre, nuevoId(), sexo)]);
    setNombre("");
    setPista(false);
    document.getElementById("nombre")?.focus();
  }
  const quitar = (id: string) => onCambio(emparejar(jugadores, id, null).filter((j) => j.id !== id));
  const cambiar = (id: string, cambio: Partial<Jugador>) => onCambio(jugadores.map((j) => (j.id === id ? { ...j, ...cambio } : j)));
  function subir(i: number) {
    if (i === 0) return;
    const js = [...jugadores];
    [js[i - 1], js[i]] = [js[i], js[i - 1]];
    onCambio(js);
  }

  const sinSexo = faltaSexo(jugadores);
  const listo = (parejas ? todosEmparejados(jugadores) : jugadores.length >= 2) && sinSexo.length === 0;
  const falta = jugadores.length < 2 ? "Faltan jugadores"
    : sinSexo.length ? `Falta: ¿${sinSexo[0].nombre} es hombre o mujer?`
    : "Cada persona necesita su pareja";

  return (
    <main className="pantalla">
      <header className="barra"><button className="volver" onClick={onAtras} aria-label="Atrás">‹</button><h1>{parejas ? "¿Qué parejas juegan?" : "¿Quiénes juegan?"}</h1></header>
      <div className="contenido">
        <p className="intro">
          {parejas
            ? "Pongan los nombres y escojan quién es pareja de quién."
            : <>Siéntense en círculo y pongan los nombres <b>en el orden en que están sentados</b>. Así el juego sabe quién está a tu derecha, a tu izquierda y al frente. Si pueden, <b>alternen hombre y mujer</b>.</>}
        </p>
        <form className="agregar" onSubmit={(e) => { e.preventDefault(); if (sePuede) setPista(true); }}>
          <input id="nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Nombre" maxLength={16} autoComplete="off" aria-label="Nombre del jugador" enterKeyHint="done" />
        </form>
        <div className="agregar-sexo">
          <button className="btn chico" disabled={!sePuede} onClick={() => agregar("h")}>+ Hombre</button>
          <button className="btn chico" disabled={!sePuede} onClick={() => agregar("m")}>+ Mujer</button>
        </div>
        {repetido && <p className="nota">Ya hay alguien con ese nombre.</p>}
        {pista && <p className="nota">Toca «Hombre» o «Mujer» para agregar a {nombre.trim()}.</p>}
        <p className="nota">{POR_QUE_SEXO}</p>
        <ol className="lista">
          {jugadores.map((j, i) => (
            <li key={j.id} className="jug">
              <div className="jug-fila">
                <b><span className="puesto">{i + 1}</span>{j.nombre}{j.sexo && <button className="etiqueta cambiable" onClick={() => cambiar(j.id, { sexo: j.sexo === "h" ? "m" : "h" })} aria-label={`${NOMBRE_SEXO[j.sexo]}. Tocar para cambiar`}>{NOMBRE_SEXO[j.sexo]} ⇄</button>}</b>
                <span className="jug-botones">
                  {!parejas && i > 0 && <button className="quitar" onClick={() => subir(i)} aria-label={`Subir a ${j.nombre}`}>Subir</button>}
                  <button className="quitar" onClick={() => quitar(j.id)} aria-label={`Quitar a ${j.nombre}`}>Quitar</button>
                </span>
              </div>
              {!j.sexo && (
                <div className="falta-sexo">
                  <p className="nota sin-margen">¿{j.nombre} es hombre o mujer?</p>
                  <ElegirSexo sexo={null} nombre={j.nombre} onCambio={(sexo) => cambiar(j.id, { sexo })} />
                </div>
              )}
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
