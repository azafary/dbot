// Editor de las preguntas propias (hasta 3 por jugador). Lo usan la sala y el modo de un celular.
import { ElegirLimites } from "../componentes";
import { MODOS } from "../datos";
import { MAX_PREGUNTAS } from "../preguntas";
import type { PreguntaPropia } from "../tipos";

export type Borrador = Omit<PreguntaPropia, "id">;
const VACIA: Borrador = { modo: "verdad", texto: "", etiquetas: [] };
const COMIENZO: Record<Borrador["modo"], string> = { verdad: "", reto: "", yo_nunca: "Yo nunca he " };
const QUIEN = [["{derecha}", "el de la derecha"], ["{izquierda}", "el de la izquierda"], ["{frente}", "el del frente"], ["{otro}", "alguien al azar"]] as const;

/** Siempre 3 espacios para escribir, con las que ya había primero. */
export function borradores(guardadas: Borrador[] = []): Borrador[] {
  return [...guardadas.map(({ modo, texto, etiquetas }) => ({ modo, texto, etiquetas })), VACIA, VACIA, VACIA].slice(0, MAX_PREGUNTAS);
}

/** Solo las que tienen algo escrito de verdad. */
export function soloLlenas(lista: Borrador[]): Borrador[] {
  return lista.filter((q) => q.texto.trim().length >= 3 && q.texto.trim() !== COMIENZO[q.modo].trim());
}

export function textoListo(lista: Borrador[]): string {
  const n = soloLlenas(lista).length;
  return n ? `Listo (${n} ${n === 1 ? "pregunta" : "preguntas"})` : "Listo, sin preguntas";
}

export function EditorPreguntas({ nombre, lista, onCambio }: { nombre: string; lista: Borrador[]; onCambio: (l: Borrador[]) => void }) {
  const cambiar = (i: number, c: Partial<Borrador>) => onCambio(lista.map((q, k) => (k === i ? { ...q, ...c } : q)));
  return (
    <>
      <p className="intro">{nombre}, escribe hasta {MAX_PREGUNTAS} preguntas o retos para esta partida (es opcional). Salen mezcladas con las demás cartas, <b>sin decir quién las escribió</b>, y a ti no te salen.</p>
      {lista.map((q, i) => (
        <div key={i} className="jug pregunta-propia">
          <div className="chips">
            {(["verdad", "reto", "yo_nunca"] as const).map((m) => (
              <button key={m} className="chip mini" aria-pressed={q.modo === m}
                onClick={() => cambiar(i, { modo: m, texto: q.texto.trim() && q.texto !== COMIENZO[q.modo] ? q.texto : COMIENZO[m] })}>
                {MODOS[m].emoji} {MODOS[m].nombre}
              </button>
            ))}
          </div>
          <label htmlFor={`pp-${i}`} className="nota sin-margen">{i + 1}. {q.modo === "reto" ? "Tu reto" : q.modo === "yo_nunca" ? "Tu «Yo nunca»" : "Tu pregunta"}</label>
          <textarea id={`pp-${i}`} value={q.texto} maxLength={200} rows={2}
            placeholder={q.modo === "reto" ? "Ej.: Dale un beso en el cuello a…" : q.modo === "yo_nunca" ? "Yo nunca he…" : "Ej.: ¿Con quién de aquí te encerrarías una noche?"}
            onChange={(ev) => cambiar(i, { texto: ev.target.value })} />
          {q.modo === "reto" && (
            <div className="chips">
              {QUIEN.map(([v, txt]) => (
                <button key={v} className="chip mini" onClick={() => cambiar(i, { texto: `${q.texto.trimEnd()} ${v}`.trimStart() })}>+ {txt}</button>
              ))}
            </div>
          )}
          {q.texto.trim().length >= 3 && (
            <details className="temas">
              <summary>¿De qué trata? (para respetar los límites de los demás)</summary>
              <ElegirLimites limites={q.etiquetas} onCambio={(etiquetas) => cambiar(i, { etiquetas })} />
            </details>
          )}
        </div>
      ))}
      <p className="nota">En los retos, «+ el de la derecha» y los demás botones ponen el nombre de esa persona cuando salga la carta.</p>
    </>
  );
}
