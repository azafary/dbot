import { nuevaPartida } from "./engine";
import { useEstado } from "./estado";
import { Ajustes } from "./pantallas/Ajustes";
import { Edad } from "./pantallas/Edad";
import { Final } from "./pantallas/Final";
import { Inicio } from "./pantallas/Inicio";
import { Juego } from "./pantallas/Juego";
import { Jugadores } from "./pantallas/Jugadores";
import { Limites } from "./pantallas/Limites";
import type { Pantalla } from "./estado";

export default function App() {
  const [e, set] = useEstado();
  const ir = (pantalla: Pantalla) => set((x) => ({ ...x, pantalla }));
  const empezar = () => set((x) => ({ ...x, pantalla: "juego", partida: nuevaPartida(x.jugadores, x.ajustes) }));

  const pantalla = (e.pantalla === "juego" || e.pantalla === "final") && !e.partida ? "inicio" : e.pantalla;

  switch (pantalla) {
    case "edad":
      return <Edad onSi={() => set((x) => ({ ...x, mayorDeEdad: true, pantalla: "inicio" }))} />;
    case "inicio":
      return <Inicio hayPartida={!!e.partida} onNueva={() => ir("jugadores")} onSeguir={() => ir("juego")} />;
    case "jugadores":
      return <Jugadores jugadores={e.jugadores} onCambio={(jugadores) => set((x) => ({ ...x, jugadores }))}
        onSeguir={() => ir("limites")} onAtras={() => ir("inicio")} />;
    case "limites":
      return <Limites jugadores={e.jugadores} onCambio={(jugadores) => set((x) => ({ ...x, jugadores }))}
        onSeguir={() => ir("ajustes")} onAtras={() => ir("jugadores")} />;
    case "ajustes":
      return <Ajustes ajustes={e.ajustes} jugadores={e.jugadores} onCambio={(ajustes) => set((x) => ({ ...x, ajustes }))}
        onJugar={empezar} onAtras={() => ir("limites")} />;
    case "juego":
      return <Juego partida={e.partida!} onCambio={(partida) => set((x) => ({ ...x, partida }))} onTerminar={() => ir("final")} />;
    case "final":
      return <Final partida={e.partida!} onRevancha={empezar} onInicio={() => set((x) => ({ ...x, partida: null, pantalla: "inicio" }))} />;
  }
}
