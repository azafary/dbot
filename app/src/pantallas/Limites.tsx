import { useState } from "react";
import { ETIQUETAS } from "../datos";
import type { Etiqueta, Jugador } from "../tipos";
import { Tapa } from "../ui";

export function Limites({ jugadores, onCambio, onSeguir, onAtras }: {
  jugadores: Jugador[];
  onCambio: (j: Jugador[]) => void;
  onSeguir: () => void;
  onAtras: () => void;
}) {
  const [i, setI] = useState(0);
  const [visto, setVisto] = useState(false);
  const j = jugadores[i];

  function siguiente() {
    setVisto(false);
    if (i + 1 < jugadores.length) setI(i + 1);
    else onSeguir();
  }
  function alternar(e: Etiqueta) {
    const limites = j.limites.includes(e) ? j.limites.filter((x) => x !== e) : [...j.limites, e];
    onCambio(jugadores.map((x) => (x.id === j.id ? { ...x, limites } : x)));
  }

  return (
    <main className="pantalla">
      <header className="barra">
        <button className="volver" onClick={onAtras} aria-label="Atrás">‹</button>
        <h1>Límites secretos</h1>
        <span className="paso">{i + 1} de {jugadores.length}</span>
      </header>
      {!visto ? (
        <Tapa nombre={j.nombre} texto="Vas a marcar en secreto lo que no quieres que te toque. Nadie más lo va a ver."
          onListo={() => setVisto(true)}
          extra={i === 0 && (
            <button className="enlace" onClick={() => { onCambio(jugadores.map((x) => ({ ...x, limites: [] }))); onSeguir(); }}>
              Saltar: nadie tiene límites
            </button>
          )} />
      ) : (
        <>
          <div className="contenido">
            <p className="intro">{j.nombre}, aquí sale de todo mezclado, de lo más suave a lo más caliente. Toca lo que <b>no</b> quieres que te salga: el juego no te va a sacar esas cartas ni te va a escoger para ellas.</p>
            <div className="chips grandes">
              {(Object.entries(ETIQUETAS) as [Etiqueta, string][]).map(([e, nombre]) => (
                <button key={e} className="chip no" aria-pressed={j.limites.includes(e)} onClick={() => alternar(e)}>{nombre}</button>
              ))}
            </div>
            <p className="nota">Si tienes un límite en una carta de grupo (como Yo Nunca), esa carta no sale para nadie. Así nadie sabe quién lo marcó.</p>
          </div>
          <footer className="pie-acciones">
            <button className="btn" onClick={siguiente}>{j.limites.length ? `Listo (${j.limites.length} límites)` : "Listo, sin límites"}</button>
          </footer>
        </>
      )}
    </main>
  );
}
