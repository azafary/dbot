import { useState } from "react";
import { Hoja, Logo } from "../ui";

export function Inicio({ hayPartida, onNueva, onSeguir }: { hayPartida: boolean; onNueva: () => void; onSeguir: () => void }) {
  const [reglas, setReglas] = useState(false);
  return (
    <main className="pantalla centro portada">
      <Logo grande />
      <p className="lema">Verdades, retos y confesiones. El que no se atreve, toma.</p>
      <div className="acciones">
        {hayPartida && <button className="btn" onClick={onSeguir}>Seguir la partida</button>}
        <button className={hayPartida ? "btn sec" : "btn"} onClick={onNueva}>Nueva partida</button>
        <button className="btn sec" disabled>Modo sala (cada uno con su cel): muy pronto</button>
        <button className="enlace" onClick={() => setReglas(true)}>¿Cómo se juega?</button>
      </div>
      {reglas && (
        <Hoja titulo="Cómo se juega" onCerrar={() => setReglas(false)}>
          <ul className="reglas">
            <li>Pongan los nombres. Cada uno marca <b>en secreto</b> lo que no quiere que le toque.</li>
            <li>A cada uno le sale una carta en su turno: verdad, reto, yo nunca, votación, duelo, regla o confesionario.</li>
            <li>El que no responde o no cumple, toma. <b>1 trago = 1 sorbo.</b></li>
            <li>Cada quien tiene comodines para saltar una carta sin tomar.</li>
            <li>Quien no toma alcohol cumple una penitencia en vez del trago.</li>
            <li>Si un reto toca a otra persona, esa persona puede decir que no sin castigo.</li>
            <li>Empiezan suave (🧊) y el juego va subiendo de nivel solo. El 😈 solo si todo el mundo está de acuerdo.</li>
          </ul>
          <button className="btn" onClick={() => setReglas(false)}>Dale</button>
        </Hoja>
      )}
    </main>
  );
}
