// Piezas que comparten el modo de un celular y el modo sala.
import { ETIQUETAS, MODOS } from "./datos";
import { MODOS_DE_GRUPO, textoTragos } from "./engine";
import type { Etiqueta, ReglaActiva, Turno } from "./tipos";

export function DeQuien({ turno, nombre }: { turno: Turno; nombre: string }) {
  return (
    <p className="de-quien">
      {MODOS_DE_GRUPO.includes(turno.carta.modo) ? <>Lee <b>{nombre}</b>, para todo el mundo</> : <>Turno de <b>{nombre}</b></>}
    </p>
  );
}

export function CartaVista({ turno, nombre }: { turno: Turno; nombre: string }) {
  const { carta } = turno;
  return (
    <article data-id={carta.id} className={`carta m-${carta.modo}`}>
      <div className="carta-top">
        <span>{MODOS[carta.modo].emoji} {MODOS[carta.modo].nombre}</span>
        <span>{textoTragos(carta.tragos)}</span>
      </div>
      {carta.autor && <p className="carta-autor">✍️ La escribió alguien de la sala</p>}
      <p className="carta-txt">{turno.texto}</p>
      <p className="carta-regla">
        {MODOS[carta.modo].regla
          .replace("{tragos}", textoTragos(carta.tragos))
          .replace("{rondas}", String(carta.rondas ?? ""))
          .replace("{jugador}", nombre)}
      </p>
    </article>
  );
}

export function ReglasActivas({ reglas, onRomper }: { reglas: ReglaActiva[]; onRomper: (r: ReglaActiva) => void }) {
  if (!reglas.length) return null;
  return (
    <div className="reglas-activas">
      {reglas.map((r) => (
        <div key={r.cartaId} className="regla">
          <span className="regla-txt">📜 <em>Hasta la ronda {r.hastaRonda}:</em> {r.texto}</span>
          <button className="chip mini" onClick={() => onRomper(r)}>La rompieron</button>
        </div>
      ))}
    </div>
  );
}

export function ElegirLimites({ limites, onCambio }: { limites: Etiqueta[]; onCambio: (l: Etiqueta[]) => void }) {
  return (
    <div className="chips grandes">
      {(Object.entries(ETIQUETAS) as [Etiqueta, string][]).map(([e, nombre]) => (
        <button key={e} className="chip no" aria-pressed={limites.includes(e)}
          onClick={() => onCambio(limites.includes(e) ? limites.filter((x) => x !== e) : [...limites, e])}>{nombre}</button>
      ))}
    </div>
  );
}
