import { useState } from "react";
import { LISTA_MODOS, MODOS, NIVELES } from "../datos";
import { modoPosible } from "../engine";
import type { Ajustes as TAjustes, Jugador, Modo, Nivel } from "../tipos";
import { Hoja } from "../ui";

export function porQueNo(m: Modo, jugadores: Jugador[]): string | null {
  if (modoPosible(m, jugadores)) return null;
  return m === "pareja" ? "no hay parejas" : "necesita 3+";
}

/** Botones para escoger el nivel máximo. El 😈 pide que todo el mundo esté de acuerdo. */
export function EscogerNivel({ valor, onCambio }: { valor: Nivel; onCambio: (n: Nivel) => void }) {
  const [pedir4, setPedir4] = useState(false);
  return (
    <>
      <div className="niveles">
        {NIVELES.map((l) => (
          <button key={l.nivel} className={`nv n${l.nivel}`} aria-pressed={valor === l.nivel}
            onClick={() => (l.nivel === 4 && valor !== 4 ? setPedir4(true) : onCambio(l.nivel as Nivel))}>
            <b>{l.emoji} {l.nombre}</b>
            <span>{l.descripcion}</span>
          </button>
        ))}
      </div>
      {pedir4 && (
        <Hoja titulo="😈 Sin filtro" onCerrar={() => setPedir4(false)}>
          <p>Aquí sale lo más fuerte: tríos, juguetes, lap dance y ropa interior. Solo se activa si <b>todo el mundo</b> está de acuerdo.</p>
          <div className="acciones">
            <button className="btn" onClick={() => { onCambio(4); setPedir4(false); }}>Todos estamos de acuerdo</button>
            <button className="btn sec" onClick={() => setPedir4(false)}>Mejor no</button>
          </div>
        </Hoja>
      )}
    </>
  );
}

export function Ajustes({ ajustes, jugadores, onCambio, onJugar, onAtras }: {
  ajustes: TAjustes;
  jugadores: Jugador[];
  onCambio: (a: TAjustes) => void;
  onJugar: () => void;
  onAtras: () => void;
}) {
  const set = (c: Partial<TAjustes>) => onCambio({ ...ajustes, ...c });
  const activos = LISTA_MODOS.filter((m) => ajustes.modos[m] && modoPosible(m, jugadores));

  return (
    <main className="pantalla">
      <header className="barra"><button className="volver" onClick={onAtras} aria-label="Atrás">‹</button><h1>¿Hasta dónde llegamos?</h1></header>
      <div className="contenido">
        <EscogerNivel valor={ajustes.nivelMax} onCambio={(n) => set({ nivelMax: n })} />

        <label className="switch fila">
          <input type="checkbox" checked={ajustes.subidaAuto} onChange={(e) => set({ subidaAuto: e.target.checked })} />
          <span>Subida automática: empezar en 🧊 e ir subiendo</span>
        </label>
        {ajustes.subidaAuto && ajustes.nivelMax > 1 && (
          <div className="opcion">
            <span>Subir un nivel cada</span>
            <div className="chips">
              {[2, 3, 4].map((n) => (
                <button key={n} className="chip" aria-pressed={ajustes.rondasPorNivel === n} onClick={() => set({ rondasPorNivel: n })}>{n} rondas</button>
              ))}
            </div>
          </div>
        )}

        <h2 className="sec">Modos</h2>
        <div className="chips">
          {LISTA_MODOS.map((m) => {
            const no = porQueNo(m, jugadores);
            return (
              <button key={m} className="chip" disabled={!!no} aria-pressed={ajustes.modos[m] && !no}
                onClick={() => set({ modos: { ...ajustes.modos, [m]: !ajustes.modos[m] } })}>
                {MODOS[m].emoji} {MODOS[m].nombre}{no ? ` (${no})` : ""}
              </button>
            );
          })}
        </div>

        <div className="opcion">
          <span>Comodines por persona</span>
          <div className="chips">
            {[0, 1, 2, 3].map((n) => (
              <button key={n} className="chip" aria-pressed={ajustes.comodines === n} onClick={() => set({ comodines: n })}>{n}</button>
            ))}
          </div>
        </div>
      </div>
      <footer className="pie-acciones">
        <button className="btn" disabled={activos.length === 0} onClick={onJugar}>{activos.length ? "¡A jugar!" : "Enciende algún modo"}</button>
      </footer>
    </main>
  );
}
