import { useEffect, useRef, useState } from "react";
import { cerrarLector, leer, leerFoto, prepararLector, recortar } from "../verificacion/lector";
import { edad, type Fecha } from "../verificacion/mrz";

type Fase = "intro" | "cargando" | "camara" | "foto" | "ok" | "menor" | "fallo";

/**
 * Verificación de edad con la cédula (o el pasaporte): lee la zona MRZ con la cámara, dentro del
 * celular, y calcula la edad. No guarda ni envía la imagen, el nombre ni el número de cédula.
 */
export default function Verificar({ onVerificado, onCancelar }: { onVerificado: (edad: number) => void; onCancelar: () => void }) {
  const [fase, setFase] = useState<Fase>("intro");
  const [progreso, setProgreso] = useState(0);
  const [aviso, setAviso] = useState("");
  const [anios, setAnios] = useState(0);
  const video = useRef<HTMLVideoElement>(null);
  const marco = useRef<HTMLDivElement>(null);
  const flujo = useRef<MediaStream | null>(null);
  const activo = useRef(false);

  const apagarCamara = () => {
    activo.current = false;
    flujo.current?.getTracks().forEach((t) => t.stop());
    flujo.current = null;
  };
  useEffect(() => () => { apagarCamara(); void cerrarLector(); }, []);

  function terminar(n: Fecha) {
    apagarCamara();
    const e = edad(n);
    setAnios(e);
    setFase(e >= 18 ? "ok" : "menor");
    void cerrarLector();
  }

  async function abrirCamara() {
    setFase("cargando");
    try {
      const [stream] = await Promise.all([
        navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false }),
        prepararLector(setProgreso),
      ]);
      flujo.current = stream;
      setFase("camara");
    } catch (err) {
      apagarCamara();
      setAviso(err instanceof DOMException && err.name === "NotAllowedError"
        ? "No diste permiso para usar la cámara. Puedes tomar una foto en su lugar."
        : "No se pudo abrir la cámara aquí. Prueba tomando una foto.");
      setFase("fallo");
    }
  }

  // Lectura continua mientras la cámara está abierta.
  useEffect(() => {
    if (fase !== "camara" || !video.current || !flujo.current) return;
    const v = video.current;
    v.srcObject = flujo.current;
    void v.play().catch(() => {});
    activo.current = true;
    const inicio = Date.now();
    let anterior: string | null = null;

    const ciclo = async () => {
      if (!activo.current) return;
      if (v.readyState >= 2 && marco.current) {
        const r = zonaEnVideo(v, marco.current);
        const lectura = await leer(recortar(v, r.x, r.y, r.w, r.h)).catch(() => null);
        if (!activo.current) return;
        if (lectura) {
          const clave = JSON.stringify(lectura.nacimiento);
          // Dos lecturas iguales seguidas: así no se cuela una lectura mala por casualidad.
          if (clave === anterior) return terminar(lectura.nacimiento);
          anterior = clave;
          setAviso("Casi… quédate quieto un segundo.");
        } else if (Date.now() - inicio > 12000) {
          setAviso("Consejos: buena luz, sin reflejos, y las 3 líneas de abajo dentro de la franja.");
        }
      }
      setTimeout(ciclo, 350);
    };
    setAviso("Buscando las 3 líneas de abajo…");
    void ciclo();
    return () => { activo.current = false; };
  }, [fase]);

  async function conFoto(archivo: File | undefined) {
    if (!archivo) return;
    apagarCamara();
    setFase("foto");
    try {
      await prepararLector(setProgreso);
      const imagen = await createImageBitmap(archivo);
      const lectura = await leerFoto(imagen);
      imagen.close();
      if (lectura) return terminar(lectura.nacimiento);
      setAviso("No pude leer las 3 líneas de abajo en esa foto. Tómala de cerca, derecha, con buena luz y sin reflejos.");
    } catch {
      setAviso("No pude abrir esa foto. Prueba con otra.");
    }
    setFase("fallo");
  }

  const botonFoto = (texto: string, clase = "btn sec") => (
    <label className={`${clase} archivo`}>
      {texto}
      <input type="file" accept="image/*" capture="environment" onChange={(e) => void conFoto(e.target.files?.[0])} />
    </label>
  );

  return (
    <main className="pantalla">
      <header className="barra"><button className="volver" onClick={() => { apagarCamara(); onCancelar(); }} aria-label="Atrás">‹</button><h1>Verificar mi edad</h1></header>
      {fase === "intro" && (
        <>
          <div className="contenido">
            <p className="intro">Voltea tu cédula: abajo en el reverso hay <b>3 líneas de letras y &lt;&lt;&lt;</b>. La cámara lee solo esas líneas para sacar tu fecha de nacimiento y calcular tu edad.</p>
            <ul className="reglas">
              <li>Todo pasa <b>dentro de tu celular</b>: la imagen, tu nombre y tu número de cédula no se guardan ni se envían a ningún lado.</li>
              <li>Sirve con la cédula de 2014, con la nueva y con el pasaporte.</li>
              <li>La primera vez se descarga el lector (unos 5 MB).</li>
            </ul>
          </div>
          <footer className="pie-acciones">
            <button className="btn" onClick={() => void abrirCamara()}>Abrir la cámara</button>
            {botonFoto("Mejor tomar una foto")}
          </footer>
        </>
      )}
      {(fase === "cargando" || fase === "foto") && (
        <div className="contenido centro">
          <p className="intro">{fase === "foto" ? "Leyendo la foto…" : "Preparando el lector…"}</p>
          {progreso > 0 && progreso < 1 && <div className="podio-barra ancha"><i style={{ width: `${Math.round(progreso * 100)}%` }} /></div>}
        </div>
      )}
      {fase === "camara" && (
        <>
          <div className="contenido">
            <div className="visor">
              <video ref={video} playsInline muted autoPlay />
              <div className="marco" ref={marco}><div className="franja"><span>Aquí las 3 líneas</span></div></div>
            </div>
            <p className="esperando" aria-live="polite">{aviso}</p>
          </div>
          <footer className="pie-acciones">{botonFoto("Mejor tomar una foto")}</footer>
        </>
      )}
      {fase === "ok" && (
        <>
          <div className="contenido centro">
            <p className="tapa-nombre">✓</p>
            <p className="titulo">Verificado</p>
            <p className="intro">Tienes {anios} años. Ya no hay que volver a verificar en este celular.</p>
          </div>
          <footer className="pie-acciones"><button className="btn" onClick={() => onVerificado(anios)}>Entrar</button></footer>
        </>
      )}
      {fase === "menor" && (
        <div className="contenido centro">
          <p className="titulo">Todavía no</p>
          <p className="intro">Según la cédula tienes {anios} años. Teteo es solo para mayores de 18. Vuelve cuando te toque. 😉</p>
          <button className="btn sec" onClick={onCancelar}>Salir</button>
        </div>
      )}
      {fase === "fallo" && (
        <>
          <div className="contenido centro"><p className="intro">{aviso}</p></div>
          <footer className="pie-acciones">
            <button className="btn" onClick={() => void abrirCamara()}>Intentar con la cámara</button>
            {botonFoto("Tomar una foto")}
          </footer>
        </>
      )}
    </main>
  );
}

/** La franja de la MRZ (el tercio de abajo del recuadro, con margen) en coordenadas del video real. */
function zonaEnVideo(v: HTMLVideoElement, marco: HTMLDivElement) {
  const rv = v.getBoundingClientRect(), rm = marco.getBoundingClientRect();
  // El video se muestra con object-fit: cover: se escala y se recorta por los lados.
  const escala = Math.max(rv.width / v.videoWidth, rv.height / v.videoHeight);
  const dx = (rv.width - v.videoWidth * escala) / 2, dy = (rv.height - v.videoHeight * escala) / 2;
  const x = (rm.left - rv.left - dx) / escala, w = rm.width / escala;
  const yMarco = (rm.top - rv.top - dy) / escala, hMarco = rm.height / escala;
  const y = yMarco + hMarco * 0.55, h = hMarco * 0.5;
  const cx = Math.max(0, x - w * 0.03), cy = Math.max(0, y);
  return { x: cx, y: cy, w: Math.min(v.videoWidth - cx, w * 1.06), h: Math.min(v.videoHeight - cy, h) };
}
