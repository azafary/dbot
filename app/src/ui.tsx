import type { ReactNode } from "react";
import type { Sexo } from "./tipos";

export function Logo({ grande = false }: { grande?: boolean }) {
  return <div className={grande ? "logo grande" : "logo"} aria-label="Teteo">TETEO</div>;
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

export const NOMBRE_SEXO = { h: "Hombre", m: "Mujer" } as const;

/** Hombre o mujer: solo se usa para que los retos de besos y contacto junten a hombre con mujer o a mujer con mujer. */
export function ElegirSexo({ sexo, nombre, onCambio }: { sexo: Sexo | null; nombre: string; onCambio: (s: Sexo) => void }) {
  return (
    <div className="chips sexo" role="group" aria-label={`¿${nombre} es hombre o mujer?`}>
      {(["h", "m"] as const).map((s) => (
        <button key={s} type="button" className="chip mini" aria-pressed={sexo === s} onClick={() => onCambio(s)}>{NOMBRE_SEXO[s]}</button>
      ))}
    </div>
  );
}

/** Texto que explica para qué se pregunta el sexo. */
export const POR_QUE_SEXO = "Hombre o mujer: los retos de besos y contacto solo juntan a hombre con mujer o a mujer con mujer.";
