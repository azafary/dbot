import { nuevaPartida } from "./engine";
import { aCartas } from "./preguntas";
import { useEstado } from "./estado";
import { linkDeSala } from "./estado";
import type { Pantalla } from "./estado";
import { lazy, Suspense, useEffect, useState } from "react";
import { actualizarAhora, alHaberVersionNueva, hayVersionNueva } from "./actualizar";
import { leer } from "./sala/almacen";

// La sala (y la librería de tiempo real) solo se carga cuando alguien entra a una sala.
const SalaPantalla = lazy(() => import("./pantallas/sala/SalaPantalla").then((m) => ({ default: m.SalaPantalla })));
import { Edad } from "./pantallas/Edad";
import { Final } from "./pantallas/Final";
import { Inicio } from "./pantallas/Inicio";
import { Juego } from "./pantallas/Juego";
import { Jugadores } from "./pantallas/Jugadores";
import { Limites } from "./pantallas/Limites";

/** Quita ?sala=XXXXX del link para que, al salir, no se vuelva a entrar sola. */
function quitarSalaDelLink() {
  const q = new URLSearchParams(location.search);
  q.delete("sala");
  history.replaceState(null, "", location.pathname + (q.size ? `?${q}` : ""));
}

/**
 * Cuando baja una versión nueva: en las pantallas de antes de jugar se recarga sola; a mitad de
 * partida se ofrece un botón para no cortar el turno.
 */
function AvisoVersion({ enJuego }: { enJuego: boolean }) {
  const [nueva, setNueva] = useState(hayVersionNueva);
  useEffect(() => alHaberVersionNueva(() => setNueva(true)), []);
  useEffect(() => { if (nueva && !enJuego) actualizarAhora(); }, [nueva, enJuego]);
  if (!nueva || !enJuego) return null;
  return <button className="aviso-version" onClick={actualizarAhora}>Hay una versión nueva del juego · Toca para actualizar</button>;
}

export default function App() {
  const [e, set] = useEstado();
  return <><AvisoVersion enJuego={e.pantalla === "juego" || e.pantalla === "sala"} /><Pantallas e={e} set={set} /></>;
}

function Pantallas({ e, set }: { e: ReturnType<typeof useEstado>[0]; set: ReturnType<typeof useEstado>[1] }) {
  const ir = (pantalla: Pantalla) => set((x) => ({ ...x, pantalla }));
  // Lo que ya salió (en esta partida o en las anteriores) no se repite hasta que se acaben las demás cartas.
  const historial = (x: typeof e) => x.partida?.usadas ?? x.historial ?? [];
  const empezar = () => set((x) => ({
    ...x, pantalla: "juego", historial: historial(x),
    partida: nuevaPartida(x.jugadores, x.ajustes, aCartas(x.preguntas, x.jugadores), historial(x)),
  }));

  const pantalla = (e.pantalla === "juego" || e.pantalla === "final") && !e.partida ? "inicio" : e.pantalla;

  switch (pantalla) {
    case "edad":
      return <Edad onSi={(verificado) => set((x) => ({
        ...x, mayorDeEdad: true, pantalla: linkDeSala() ? "sala" : "inicio",
        verificadoEn: verificado ? new Date().toLocaleDateString("es-DO") : x.verificadoEn ?? null,
      }))} />;
    case "inicio":
      return <Inicio hayPartida={!!e.partida} onSeguir={() => ir("juego")} salaGuardada={leer<{ codigo: string }>("teteo-sala")?.codigo ?? null} onSala={() => ir("sala")} verificado={!!e.verificadoEn}
        onNueva={(tipo) => set((x) => ({ ...x, ajustes: { ...x.ajustes, tipo }, pantalla: "jugadores" }))} />;
    case "jugadores":
      return <Jugadores tipo={e.ajustes.tipo} jugadores={e.jugadores} onCambio={(jugadores) => set((x) => ({ ...x, jugadores }))}
        onSeguir={() => ir("limites")} onAtras={() => ir("inicio")} />;
    case "limites":
      return <Limites jugadores={e.jugadores} preguntas={e.preguntas ?? {}} onCambio={(jugadores) => set((x) => ({ ...x, jugadores }))}
        onPreguntas={(id, ps) => set((x) => ({ ...x, preguntas: { ...(x.preguntas ?? {}), [id]: ps } }))}
        onSeguir={empezar} onAtras={() => ir("jugadores")} />;
    case "juego":
      return <Juego partida={e.partida!} onCambio={(partida) => set((x) => ({ ...x, partida }))} onTerminar={() => ir("final")} />;
    case "sala":
      return (
        <Suspense fallback={<main className="pantalla centro"><p className="aviso">Abriendo la sala…</p></main>}>
          <SalaPantalla onSalir={() => { quitarSalaDelLink(); ir("inicio"); }} />
        </Suspense>
      );
    case "final":
      return <Final partida={e.partida!} onRevancha={empezar} onInicio={() => set((x) => ({ ...x, historial: historial(x), partida: null, pantalla: "inicio" }))} />;
  }
}
