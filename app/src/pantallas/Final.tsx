import { textoTragos } from "../engine";
import { CREDITOS } from "../creditos";
import type { Partida } from "../tipos";
import { Logo } from "../ui";

export function Final({ partida, onRevancha, onInicio, textoSalir = "Volver al inicio", nota }: {
  partida: Partida;
  onRevancha?: () => void;
  onInicio: () => void;
  textoSalir?: string;
  nota?: string;
}) {
  const orden = [...partida.jugadores].sort((a, b) => b.tragos + b.penitencias - a.tragos - a.penitencias);
  const max = Math.max(1, ...orden.map((j) => j.tragos + j.penitencias));
  const total = orden.reduce((s, j) => s + j.tragos, 0);
  const comodines = orden.reduce((s, j) => s + (partida.ajustes.comodines - j.comodines), 0);
  return (
    <main className="pantalla">
      <header className="barra"><Logo /></header>
      <div className="contenido">
        <h1 className="titulo">{orden[0].tragos + orden[0].penitencias > 0 ? `${orden[0].nombre} se llevó la noche` : "Nadie tomó. ¿Seguro que jugaron?"}</h1>
        <p className="intro">{partida.cartasJugadas} cartas en {partida.ronda} rondas · {textoTragos(total)} en total · {comodines} {comodines === 1 ? "comodín usado" : "comodines usados"}</p>
        <ol className="podio">
          {orden.map((j) => (
            <li key={j.id}>
              <div className="podio-fila"><b>{j.nombre}</b><span>{textoTragos(j.tragos)}{j.penitencias ? ` · ${j.penitencias} ${j.penitencias === 1 ? "penitencia" : "penitencias"}` : ""}</span></div>
              <div className="podio-barra"><i style={{ width: `${((j.tragos + j.penitencias) / max) * 100}%` }} /></div>
            </li>
          ))}
        </ol>
        <p className="nota centrado">{CREDITOS.juego} · creado por {CREDITOS.creador}</p>
        <p className="aviso-final">Si tomaste, no manejes. Pidan un taxi o una app de transporte, o quédense a dormir. 🚕</p>
      </div>
      <footer className="pie-acciones">
        {onRevancha && <button className="btn" onClick={onRevancha}>Revancha</button>}
        {nota && <p className="nota centrado">{nota}</p>}
        <button className="btn sec" onClick={onInicio}>{textoSalir}</button>
      </footer>
    </main>
  );
}
