import { useState } from "react";
import { ElegirLimites } from "../componentes";
import { prepararPreguntas } from "../preguntas";
import type { Jugador, PreguntaPropia } from "../tipos";
import { Tapa } from "../ui";
import { borradores, EditorPreguntas, soloLlenas, textoListo, type Borrador } from "./EditorPreguntas";

/**
 * Cada jugador, con el celular tapado para los demás: primero sus límites secretos y después,
 * si quiere, hasta 3 preguntas suyas para la partida.
 */
export function Limites({ jugadores, preguntas, onCambio, onPreguntas, onSeguir, onAtras }: {
  jugadores: Jugador[];
  preguntas: Record<string, PreguntaPropia[]>;
  onCambio: (j: Jugador[]) => void;
  onPreguntas: (id: string, p: PreguntaPropia[]) => void;
  onSeguir: () => void;
  onAtras: () => void;
}) {
  const [i, setI] = useState(0);
  const [paso, setPaso] = useState<"tapa" | "limites" | "preguntas">("tapa");
  const [lista, setLista] = useState<Borrador[]>([]);
  const j = jugadores[i];

  function siguiente() {
    setPaso("tapa");
    if (i + 1 < jugadores.length) setI(i + 1);
    else onSeguir();
  }
  return (
    <main className="pantalla">
      <header className="barra">
        <button className="volver" onClick={onAtras} aria-label="Atrás">‹</button>
        <h1>{paso === "preguntas" ? "Tus preguntas" : "Límites secretos"}</h1>
        <span className="paso">{i + 1} de {jugadores.length}</span>
      </header>
      {paso === "tapa" ? (
        <Tapa nombre={j.nombre} texto="Vas a marcar en secreto lo que no quieres que te toque y, si quieres, escribir tus propias preguntas. Nadie más lo va a ver."
          onListo={() => setPaso("limites")}
          extra={i === 0 && (
            <button className="enlace" onClick={() => { onCambio(jugadores.map((x) => ({ ...x, limites: [] }))); onSeguir(); }}>
              Saltar: nadie tiene límites
            </button>
          )} />
      ) : paso === "limites" ? (
        <>
          <div className="contenido">
            <p className="intro">{j.nombre}, aquí sale de todo mezclado, de lo más suave a lo más caliente. Toca lo que <b>no</b> quieres que te salga: el juego no te va a sacar esas cartas ni te va a escoger para ellas.</p>
            <ElegirLimites limites={j.limites} onCambio={(limites) => onCambio(jugadores.map((x) => (x.id === j.id ? { ...x, limites } : x)))} />
            <p className="nota">Si tienes un límite en una carta de grupo (como Yo Nunca), esa carta no sale para nadie. Así nadie sabe quién lo marcó.</p>
          </div>
          <footer className="pie-acciones">
            <button className="btn" onClick={() => { setLista(borradores(preguntas[j.id])); setPaso("preguntas"); }}>
              {j.limites.length ? `Listo (${j.limites.length} límites)` : "Listo, sin límites"}
            </button>
          </footer>
        </>
      ) : (
        <>
          <div className="contenido"><EditorPreguntas nombre={j.nombre} lista={lista} onCambio={setLista} /></div>
          <footer className="pie-acciones">
            <button className="btn" onClick={() => { onPreguntas(j.id, prepararPreguntas(soloLlenas(lista))); siguiente(); }}>{textoListo(lista)}</button>
          </footer>
        </>
      )}
    </main>
  );
}
