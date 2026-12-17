// Canal de la sala: Supabase Realtime (broadcast) en producción, o BroadcastChannel entre
// pestañas del mismo navegador para pruebas (`?transporte=local`).
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_LLAVE, SUPABASE_URL } from "./config";
import type { AccionEnviada, EstadoSala } from "./tipos";

export type Mensaje =
  | { tipo: "accion"; de: string; a: AccionEnviada }
  | { tipo: "estado"; e: EstadoSala };

export interface Transporte {
  enviar(m: Mensaje): void;
  cerrar(): void;
}

export const TRANSPORTE_LOCAL = new URLSearchParams(location.search).get("transporte") === "local";

let cliente: ReturnType<typeof createClient> | null = null;

/**
 * Se une al canal de la sala. `alConectar` se llama cada vez que la conexión queda lista
 * (también al reconectar), para pedir o reenviar el estado.
 */
export function conectar(codigo: string, alRecibir: (m: Mensaje) => void, alConectar: () => void, alCaer: () => void): Transporte {
  if (TRANSPORTE_LOCAL) {
    const bc = new BroadcastChannel(`teteo-${codigo}`);
    bc.onmessage = (ev) => alRecibir(ev.data as Mensaje);
    setTimeout(alConectar, 0);
    return { enviar: (m) => bc.postMessage(m), cerrar: () => bc.close() };
  }
  cliente ??= createClient(SUPABASE_URL, SUPABASE_LLAVE, {
    auth: { persistSession: false, autoRefreshToken: false },
    realtime: { params: { eventsPerSecond: 20 } },
  });
  const canal = cliente.channel(`teteo:${codigo}`, { config: { broadcast: { self: false } } });
  canal
    .on("broadcast", { event: "m" }, ({ payload }) => alRecibir(payload as Mensaje))
    .subscribe((estado) => {
      if (estado === "SUBSCRIBED") alConectar();
      else if (estado === "CHANNEL_ERROR" || estado === "TIMED_OUT" || estado === "CLOSED") alCaer();
    });
  return {
    enviar: (m) => { void canal.send({ type: "broadcast", event: "m", payload: m }); },
    cerrar: () => { void cliente?.removeChannel(canal); },
  };
}
