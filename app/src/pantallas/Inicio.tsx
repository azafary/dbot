import { useState } from "react";
import type { TipoJuego } from "../tipos";
import { CREDITOS } from "../creditos";
import { Hoja, Logo } from "../ui";

export function Inicio({ hayPartida, onNueva, onSeguir, onSala, salaGuardada }: {
  hayPartida: boolean;
  onNueva: (t: TipoJuego) => void;
  onSeguir: () => void;
  onSala: () => void;
  salaGuardada: string | null;
}) {
  const [reglas, setReglas] = useState(false);
  const [creditos, setCreditos] = useState(false);
  return (
    <main className="pantalla centro portada">
      <Logo grande />
      <p className="lema">Verdades, retos y confesiones. El que no se atreve, toma.</p>
      <div className="acciones">
        {salaGuardada && <button className="btn sec" onClick={onSala}>Volver a la sala {salaGuardada}</button>}
        {hayPartida && <button className="btn sec" onClick={onSeguir}>Seguir la partida</button>}
        <button className="btn tipo" onClick={() => onNueva("fiesta")}>
          <b>Fiesta</b><span>Un solo celular que se pasan. Todo mezclado</span>
        </button>
        <button className="btn tipo rosa" onClick={() => onNueva("parejas")}>
          <b>Parejas</b><span>Un solo celular. Solo cartas para parejas</span>
        </button>
        <button className="btn tipo sala" onClick={onSala}>
          <b>En sala</b><span>Cada uno con su celular. Los que no tengan, se agregan desde el de otro</span>
        </button>
        <button className="enlace" onClick={() => setReglas(true)}>¿Cómo se juega?</button>
      </div>
      <button className="firma" onClick={() => setCreditos(true)}>Creado por <b>{CREDITOS.creador}</b> · Créditos</button>
      {creditos && (
        <Hoja titulo="Créditos" onCerrar={() => setCreditos(false)}>
          <Creditos />
          <button className="btn" onClick={() => setCreditos(false)}>Cerrar</button>
        </Hoja>
      )}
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

export function Creditos() {
  return (
    <div className="creditos">
      <p className="creditos-juego">{CREDITOS.juego}</p>
      <p>Idea, cartas y desarrollo: <b>{CREDITOS.creador}</b></p>
      {CREDITOS.contacto && <p><a href={CREDITOS.contacto.url}>{CREDITOS.contacto.texto}</a></p>}
      <p>Hecho en República Dominicana 🇩🇴, con jerga dominicana de verdad.</p>
      <p className="nota">Versión {CREDITOS.version} · {CREDITOS.fecha}</p>
      <p className="nota">Solo para mayores de 18 años. 1 trago = 1 sorbo: tomen con cabeza, y si tomaste, no manejes.</p>
    </div>
  );
}
