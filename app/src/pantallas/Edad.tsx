import { useState } from "react";
import { Logo } from "../ui";

export function Edad({ onSi }: { onSi: () => void }) {
  const [menor, setMenor] = useState(false);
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
            <button className="btn" onClick={onSi}>Tengo 18 o más</button>
            <button className="btn sec" onClick={() => setMenor(true)}>Soy menor de edad</button>
          </div>
          <p className="pie">Tomen con cabeza: 1 trago = 1 sorbo. Y si tomaste, no manejes.</p>
        </>
      )}
    </main>
  );
}
