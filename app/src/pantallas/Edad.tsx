import { lazy, Suspense, useState } from "react";
import { Logo } from "../ui";

// El lector de cédula (cámara + OCR) solo se descarga si alguien lo abre.
const Verificar = lazy(() => import("./Verificar"));

export function Edad({ onSi }: { onSi: (verificado: boolean) => void }) {
  const [menor, setMenor] = useState(false);
  const [verificando, setVerificando] = useState(false);

  if (verificando) {
    return (
      <Suspense fallback={<main className="pantalla centro"><p className="aviso">Abriendo el lector…</p></main>}>
        <Verificar onVerificado={() => onSi(true)} onCancelar={() => setVerificando(false)} />
      </Suspense>
    );
  }
  return (
    <main className="pantalla centro portada">
      <Logo grande />
      <p className="lema">El juego de tragos pa'l bonche</p>
      {menor ? (
        <p className="aviso">Este juego es solo para mayores de 18. Vuelve cuando te toque. 😉</p>
      ) : (
        <>
          <p className="aviso">Solo para mayores de 18 años. Aquí se habla de sexo, de ex y de cosas que no se cuentan en la mesa de la abuela.</p>
          <div className="acciones">
            <button className="btn tipo" onClick={() => setVerificando(true)}>
              <b>Verificar con mi cédula</b><span>La cámara lee tu fecha de nacimiento. No se guarda nada.</span>
            </button>
            <button className="btn sec" onClick={() => onSi(false)}>Tengo 18 o más</button>
            <button className="enlace" onClick={() => setMenor(true)}>Soy menor de edad</button>
          </div>
          <p className="pie">Tomen con cabeza: 1 trago = 1 sorbo. Y si tomaste, no manejes.</p>
        </>
      )}
    </main>
  );
}
