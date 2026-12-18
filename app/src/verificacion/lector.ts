// Lector de la MRZ con Tesseract.js, todo dentro del celular. El motor y el modelo se sirven desde
// nuestra propia web (/ocr/) y se descargan solo la primera vez que alguien abre el escáner.
import type { Worker } from "tesseract.js";
import { buscarMRZ, type LecturaMRZ } from "./mrz";

let promesa: Promise<Worker> | null = null;

export function prepararLector(onProgreso?: (fraccion: number) => void): Promise<Worker> {
  promesa ??= (async () => {
    const { createWorker, OEM, PSM } = await import("tesseract.js");
    const base = new URL("ocr/", document.baseURI).href;
    const w = await createWorker("ocrb_int", OEM.LSTM_ONLY, {
      workerPath: `${base}worker.min.js`,
      corePath: `${base}core/`,
      langPath: `${base}lang`,
      gzip: true,
      logger: (m: { status: string; progress: number }) => {
        if (m.status.startsWith("loading")) onProgreso?.(m.progress);
      },
    });
    await w.setParameters({
      tessedit_char_whitelist: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<",
      tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
    });
    return w;
  })();
  promesa.catch(() => { promesa = null; });
  return promesa;
}

export async function cerrarLector(): Promise<void> {
  const p = promesa;
  promesa = null;
  try { await (await p)?.terminate(); } catch { /* ya estaba cerrado */ }
}

/**
 * Recorta una zona de la imagen y la prepara para el OCR: escala de grises, contraste estirado
 * (del 3 % más oscuro al 3 % más claro) y tamaño grande. Funciona igual en Android y en iPhone.
 */
export function recortar(fuente: CanvasImageSource, x: number, y: number, w: number, h: number, ancho = 1400): HTMLCanvasElement {
  const escala = ancho / w;
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w * escala));
  c.height = Math.max(1, Math.round(h * escala));
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(fuente, x, y, w, h, 0, 0, c.width, c.height);
  const img = ctx.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  const hist = new Uint32Array(256);
  for (let i = 0; i < d.length; i += 4) {
    const g = (d[i] * 299 + d[i + 1] * 587 + d[i + 2] * 114) / 1000;
    d[i] = g;
    hist[g | 0]++;
  }
  const total = d.length / 4;
  let bajo = 0, alto = 255, acum = 0;
  for (let v = 0; v < 256; v++) { acum += hist[v]; if (acum > total * 0.03) { bajo = v; break; } }
  acum = 0;
  for (let v = 255; v >= 0; v--) { acum += hist[v]; if (acum > total * 0.03) { alto = v; break; } }
  const rango = Math.max(1, alto - bajo);
  for (let i = 0; i < d.length; i += 4) {
    const v = Math.min(255, Math.max(0, ((d[i] - bajo) * 255) / rango));
    d[i] = d[i + 1] = d[i + 2] = v;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

export async function leer(imagen: HTMLCanvasElement): Promise<LecturaMRZ | null> {
  const w = await prepararLector();
  const { data } = await w.recognize(imagen);
  // Diagnóstico: con ?depurar-ocr en la dirección se ve en la consola lo que leyó el OCR.
  if (location.search.includes("depurar-ocr")) console.info("[ocr]", JSON.stringify(data.text));
  return buscarMRZ(data.text);
}

/** Gira una imagen unos grados (para enderezar una foto tomada torcida). */
function girar(foto: CanvasImageSource & { width: number; height: number }, grados: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = foto.width;
  c.height = foto.height;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.translate(c.width / 2, c.height / 2);
  ctx.rotate((grados * Math.PI) / 180);
  ctx.drawImage(foto, -foto.width / 2, -foto.height / 2);
  return c;
}

/**
 * Para una foto: prueba con la mitad de abajo, el tercio de abajo y la foto entera; si no lee,
 * prueba enderezándola unos grados para cada lado.
 */
export async function leerFoto(foto: ImageBitmap | HTMLImageElement): Promise<LecturaMRZ | null> {
  for (const grados of [0, -4, 4, -8, 8]) {
    const img = grados ? girar(foto, grados) : foto;
    const W = img.width, H = img.height;
    const zonas: [number, number, number, number][] = grados
      ? [[0, H * 0.45, W, H * 0.55]]
      : [[0, H * 0.5, W, H * 0.5], [0, H * 0.62, W, H * 0.38], [0, 0, W, H]];
    for (const [x, y, w, h] of zonas) {
      const r = await leer(recortar(img, x, y, w, h, 1600));
      if (r) return r;
    }
  }
  return null;
}
