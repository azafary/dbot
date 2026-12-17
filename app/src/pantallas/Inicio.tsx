import { useState } from "react";
import type { TipoJuego } from "../tipos";
import { Hoja, Logo } from "../ui";

export function Inicio({ hayPartida, onNueva, onSeguir }: { hayPartida: boolean; onNueva: (t: TipoJuego) => void; onSeguir: () => void }) {
  const [reglas, setReglas] = useState(false);
  return (
    <main className="pantalla centro portada">
      <Logo grande />
      <p className="lema">Verdades, retos y confesiones. El que no se atreve, toma.</p>
      <div className="acciones">
        {hayPartida && <button className="btn sec" onClick={onSeguir}>Seguir la partida</button>}
        <button className="btn tipo" onClick={() => onNueva("fiesta")}>
          <b>Fiesta</b><span>Todo mezclado: verdades, retos, yo nunca, votaciones y más</span>
        </button>
        <button className="btn tipo rosa" onClick={() => onNueva("parejas")}>
          <b>Parejas</b><span>Solo preguntas y retos entre ustedes dos</span>
        </button>
        <button className="btn sec" disabled>Modo sala (cada uno con su cel): muy pronto</button>
        <button className="enlace" onClick={() => setReglas(true)}>¿Cómo se juega?</button>
      </div>
      {reglas && (
        <Hoja titulo="Cómo se juega" onCerrar={() => setReglas(false)}>
          <ul className="reglas">
            <li>Siéntense en círculo y pongan los nombres <b>en orden</b>: así el juego sabe quién está a tu derecha, a tu izquierda y al frente.</li>
            <li>Cada uno marca <b>en secreto</b> lo que no quiere que le toque.</li>
            <li>En cada turno sale una carta al azar: de lo más suave a lo más caliente, todo mezclado.</li>
            <li>El que no responde o no cumple, toma. <b>1 trago = 1 sorbo.</b></li>
            <li>Cada quien tiene 2 comodines para saltar una carta sin tomar.</li>
            <li>Quien no toma alcohol cumple una penitencia en vez del trago.</li>
            <li>Si un reto toca a otra persona, esa persona puede decir que no sin castigo.</li>
          </ul>
          <button className="btn" onClick={() => setReglas(false)}>Dale</button>
        </Hoja>
      )}
    </main>
  );
}
