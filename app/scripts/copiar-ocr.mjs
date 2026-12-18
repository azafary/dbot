// Copia a public/ocr lo que necesita el lector de cédula (Tesseract.js), para servirlo desde
// nuestra propia web y no depender de otros sitios. Se ejecuta antes de compilar.
import { copyFileSync, mkdirSync } from "node:fs";

const raiz = new URL("../", import.meta.url);
const destino = (p) => new URL(`public/ocr/${p}`, raiz);
mkdirSync(destino("core"), { recursive: true });
mkdirSync(destino("lang"), { recursive: true });

copyFileSync(new URL("node_modules/tesseract.js/dist/worker.min.js", raiz), destino("worker.min.js"));
// Solo el motor LSTM (el que usa el modelo), en sus tres variantes: el navegador escoge una.
for (const f of ["tesseract-core-relaxedsimd-lstm.wasm.js", "tesseract-core-simd-lstm.wasm.js", "tesseract-core-lstm.wasm.js"]) {
  copyFileSync(new URL(`node_modules/tesseract.js-core/${f}`, raiz), destino(`core/${f}`));
}
copyFileSync(new URL("modelo-ocr/ocrb_int.traineddata.gz", raiz), destino("lang/ocrb_int.traineddata.gz"));
console.log("✅ Lector de cédula copiado a public/ocr");
