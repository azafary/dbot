import type { ReactNode } from "react";
import { NIVELES } from "./datos";

export function Logo({ grande = false }: { grande?: boolean }) {
  return <div className={grande ? "logo grande" : "logo"} aria-label="Teteo">TETEO</div>;
}

export function Nivel({ n }: { n: number }) {
  const l = NIVELES[n - 1];
  return <span className={`nivel n${n}`}>{l.emoji} {l.nombre}</span>;
}

/** Hoja que sube desde abajo (menús y avisos). */
export function Hoja({ titulo, children, onCerrar }: { titulo: string; children: ReactNode; onCerrar?: () => void }) {
  return (
    <div className="velo" role="dialog" aria-modal="true" aria-label={titulo} onClick={(e) => e.target === e.currentTarget && onCerrar?.()}>
      <div className="hoja">
        <h2>{titulo}</h2>
        {children}
      </div>
    </div>
  );
}

/** Pantalla que tapa el contenido hasta que la persona correcta tiene el celular. */
export function Tapa({ nombre, texto, onListo, extra }: { nombre: string; texto?: string; onListo: () => void; extra?: ReactNode }) {
  return (
    <div className="tapa">
      <p className="tapa-sup">Pásale el celular a</p>
      <p className="tapa-nombre">{nombre}</p>
      <p className="tapa-txt">{texto ?? "Que nadie más mire la pantalla."}</p>
      <button className="btn" onClick={onListo}>Soy {nombre}</button>
      {extra}
    </div>
  );
}

export function Selector({ opciones, elegidos, onCambio, multiple = true }: {
  opciones: { id: string; nombre: string }[];
  elegidos: string[];
  onCambio: (ids: string[]) => void;
  multiple?: boolean;
}) {
  return (
    <div className="chips">
      {opciones.map((o) => {
        const on = elegidos.includes(o.id);
        return (
          <button key={o.id} className="chip" aria-pressed={on}
            onClick={() => onCambio(multiple ? (on ? elegidos.filter((x) => x !== o.id) : [...elegidos, o.id]) : [o.id])}>
            {o.nombre}
          </button>
        );
      })}
    </div>
  );
}
