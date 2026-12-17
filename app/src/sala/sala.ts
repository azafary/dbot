// Una sala viva en este celular: como anfitrión (manda y guarda el estado completo) o como
// invitado (envía acciones y recibe el estado público).
import type { Etiqueta, TipoJuego } from "../tipos";
import { borrar, guardar, leer, miDispositivo } from "./almacen";
import { abrir, generarLlaves, sellar } from "./cifrado";
import { aplicar, nuevaSala, nuevoCodigo, publico } from "./logica";
import type { Accion, AccionEnviada, EstadoSala, PreguntaPropia } from "./tipos";
import { conectar, type Mensaje, type Transporte } from "./transporte";

type Guardado =
  | { rol: "anfitrion"; codigo: string; estado: EstadoSala; privada: JsonWebKey }
  | { rol: "invitado"; codigo: string };

const CLAVE = "teteo-sala";
const LATIDO_MS = 8000;
/** Si un invitado no recibe nada en este tiempo, el anfitrión se considera desconectado. */
export const SIN_ANFITRION_MS = 25000;

export class Sala {
  readonly dispositivo = miDispositivo();
  /** Estado completo (anfitrión) o público (invitado). */
  private estado: EstadoSala | null = null;
  private privada: JsonWebKey | null = null;
  private t: Transporte | null = null;
  private latido: ReturnType<typeof setInterval> | null = null;
  private escuchas = new Set<() => void>();
  private cola: Promise<void> = Promise.resolve();
  conectado = false;
  ultimoEstado = 0;
  readonly abiertaEn = Date.now();

  private constructor(readonly rol: "anfitrion" | "invitado", readonly codigo: string) {}

  /** Lo que muestra la pantalla: siempre el estado público (sin límites ni respuestas secretas). */
  get vista(): EstadoSala | null {
    return this.estado && (this.rol === "anfitrion" ? publico(this.estado) : this.estado);
  }

  static async crear(tipo: TipoJuego): Promise<Sala> {
    const llaves = await generarLlaves();
    const s = new Sala("anfitrion", nuevoCodigo());
    s.privada = llaves.privada;
    s.estado = nuevaSala(s.codigo, s.dispositivo, llaves.publica, tipo);
    s.guardarLocal();
    s.abrirCanal();
    return s;
  }

  static unirse(codigo: string): Sala {
    const s = new Sala("invitado", codigo);
    guardar(CLAVE, { rol: "invitado", codigo } satisfies Guardado);
    s.abrirCanal();
    return s;
  }

  /** La sala que este celular tenía abierta, si la había. */
  static guardada(): { rol: "anfitrion" | "invitado"; codigo: string } | null {
    const g = leer<Guardado>(CLAVE);
    return g ? { rol: g.rol, codigo: g.codigo } : null;
  }

  static reanudar(): Sala | null {
    const g = leer<Guardado>(CLAVE);
    if (!g) return null;
    const s = new Sala(g.rol, g.codigo);
    if (g.rol === "anfitrion") { s.estado = { ...g.estado, preguntas: g.estado.preguntas ?? {} }; s.privada = g.privada; }
    s.abrirCanal();
    return s;
  }

  suscribir(f: () => void): () => void {
    this.escuchas.add(f);
    return () => { this.escuchas.delete(f); };
  }

  /** Hace una acción: el anfitrión la aplica directo; un invitado se la envía (cifrando lo privado). */
  async hacer(a: Accion): Promise<void> {
    if (this.rol === "anfitrion") return this.procesar(a, this.dispositivo);
    const llave = this.estado?.llave;
    let enviada: AccionEnviada;
    if (a.t === "limites" || a.t === "responder" || a.t === "preguntas") {
      if (!llave) return;
      const sobre = await sellar(llave, a.t === "limites" ? a.limites : a.t === "preguntas" ? a.preguntas : a.valor);
      enviada = { t: a.t, id: a.id, sobre };
    } else enviada = a;
    this.t?.enviar({ tipo: "accion", de: this.dispositivo, a: enviada });
  }

  salir(): void {
    if (this.latido) clearInterval(this.latido);
    this.t?.cerrar();
    this.t = null;
    borrar(CLAVE);
    this.escuchas.clear();
  }

  // ---------- interno ----------

  private avisar() { for (const f of this.escuchas) f(); }

  private guardarLocal() {
    if (this.rol === "anfitrion" && this.estado && this.privada) {
      guardar(CLAVE, { rol: "anfitrion", codigo: this.codigo, estado: this.estado, privada: this.privada } satisfies Guardado);
    }
  }

  private abrirCanal() {
    this.t = conectar(this.codigo, (m) => this.recibir(m), () => {
      this.conectado = true;
      if (this.rol === "invitado") this.t?.enviar({ tipo: "accion", de: this.dispositivo, a: { t: "hola" } });
      else this.difundir();
      this.avisar();
    }, () => { this.conectado = false; this.avisar(); });
    if (this.rol === "anfitrion") this.latido = setInterval(() => this.difundir(), LATIDO_MS);
  }

  private difundir() {
    if (this.estado) this.t?.enviar({ tipo: "estado", e: publico(this.estado) });
  }

  private recibir(m: Mensaje) {
    if (this.rol === "anfitrion" && m.tipo === "accion") {
      this.cola = this.cola.then(() => this.procesarEnviada(m.a, m.de)).catch(() => {});
    } else if (this.rol === "invitado" && m.tipo === "estado" && m.e.codigo === this.codigo) {
      // Se acepta si es más nuevo, o si hace rato no llegaba nada (el anfitrión pudo reiniciar).
      const viejo = this.estado && m.e.version < this.estado.version && Date.now() - this.ultimoEstado < SIN_ANFITRION_MS;
      this.ultimoEstado = Date.now();
      if (!viejo) { this.estado = m.e; this.avisar(); }
    }
  }

  private async procesarEnviada(a: AccionEnviada, de: string) {
    let plana: Accion;
    if (a.t === "limites") plana = { t: "limites", id: a.id, limites: (await abrir(this.privada!, a.sobre)) as Etiqueta[] };
    else if (a.t === "responder") plana = { t: "responder", id: a.id, valor: (await abrir(this.privada!, a.sobre)) as boolean | string };
    else if (a.t === "preguntas") plana = { t: "preguntas", id: a.id, preguntas: (await abrir(this.privada!, a.sobre)) as Omit<PreguntaPropia, "id">[] };
    else plana = a;
    await this.procesar(plana, de);
  }

  private async procesar(a: Accion, de: string) {
    if (!this.estado) return;
    const nuevo = aplicar(this.estado, a, de);
    if (nuevo !== this.estado) {
      this.estado = nuevo;
      this.guardarLocal();
      this.avisar();
    }
    this.difundir(); // siempre responde (también al "hola" de alguien que llega)
  }
}
