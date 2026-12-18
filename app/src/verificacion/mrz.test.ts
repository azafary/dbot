import { describe, expect, it } from "vitest";
import { buscarMRZ, digitoControl, edad } from "./mrz";

const HOY = new Date(2026, 11, 18); // 18 de diciembre de 2026

/** Arma una MRZ TD1 válida, con sus dígitos de control, como la de una cédula dominicana. */
function td1(nac: string, vence = "310415", doc = "40212345678") {
  const docN = doc.slice(0, 9);
  const l1 = `IDDOM${docN}${digitoControl(docN)}${(doc.slice(9) + "<<<<<<<<<<<<<<<").slice(0, 15)}`;
  const medio = `${nac}${digitoControl(nac)}M${vence}${digitoControl(vence)}DOM<<<<<<<<<<<`;
  const comp = l1.slice(5, 30) + medio.slice(0, 7) + medio.slice(8, 15) + medio.slice(18, 29);
  const l2 = medio + digitoControl(comp);
  return [l1, l2, "PEREZ<GOMEZ<<JUAN<CARLOS<<<<<<"].join("\n");
}

describe("dígito de control ICAO", () => {
  it("coincide con el ejemplo oficial del estándar", () => {
    expect(digitoControl("740812")).toBe(2);
    expect(digitoControl("120415")).toBe(9);
    expect(digitoControl("D23145890")).toBe(7);
  });
});

describe("lectura de la MRZ", () => {
  it("lee el ejemplo oficial ICAO de documento TD1", () => {
    const r = buscarMRZ("I<UTOD231458907<<<<<<<<<<<<<<<\n7408122F1204159UTO<<<<<<<<<<<6\nERIKSSON<<ANNA<MARIA<<<<<<<<<<", HOY);
    expect(r).toEqual({ formato: "TD1", pais: "UTO", nacimiento: { anio: 1974, mes: 8, dia: 12 } });
  });

  it("lee una cédula dominicana", () => {
    const r = buscarMRZ(td1("950321"), HOY)!;
    expect(r.pais).toBe("DOM");
    expect(r.nacimiento).toEqual({ anio: 1995, mes: 3, dia: 21 });
  });

  it("lee un pasaporte (TD3)", () => {
    const r = buscarMRZ("P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<\nL898902C36UTO7408122F1204159ZE184226B<<<<<10", HOY);
    expect(r?.formato).toBe("TD3");
    expect(r?.nacimiento).toEqual({ anio: 1974, mes: 8, dia: 12 });
  });

  it("aguanta los errores típicos del OCR: espacios, O por 0, I por 1 y basura alrededor", () => {
    const sucio = td1("030907").replace("030907", "O3O9O7").split("\n").map((l) => ` ${l.replace(/</g, "< ")} `).join("\n");
    const r = buscarMRZ(`Registro de nacimiento\n${sucio}\nJCE`, HOY);
    expect(r?.nacimiento).toEqual({ anio: 2003, mes: 9, dia: 7 });
  });

  it("lee la salida real del OCR aunque se coma los < del final o meta una letra de más", () => {
    // Salidas reales de Tesseract.js con el modelo ocrb_int sobre tarjetas de prueba
    const mayor = "IDDOM0012345678<<<<<<<<<<<<<\n9807154F3104150DOM<<<<<<<<<<\nPRUEBA<";
    const menor = "IDDOM0012345678<<<<<<<<<<<<<\n1003042F3104150D0OM<<<<<<<<<<\nPRUEBA<";
    expect(buscarMRZ(mayor, HOY)?.nacimiento).toEqual({ anio: 1998, mes: 7, dia: 15 });
    expect(buscarMRZ(menor, HOY)?.nacimiento).toEqual({ anio: 2010, mes: 3, dia: 4 });
  });

  it("rechaza una fecha cambiada a mano (el dígito de control no cuadra)", () => {
    // Alguien nacido en 2012 cambia el año a 2006 en la línea 2, sin saber recalcular el dígito de control.
    const [l1, l2, l3] = td1("120321").split("\n");
    const falsa = [l1, "060321" + l2.slice(6), l3].join("\n");
    expect(buscarMRZ(td1("120321"), HOY)).not.toBeNull();
    expect(buscarMRZ(falsa, HOY)).toBeNull();
  });

  it("no inventa nada con texto que no es MRZ", () => {
    expect(buscarMRZ("JUNTA CENTRAL ELECTORAL\nCEDULA DE IDENTIDAD Y ELECTORAL", HOY)).toBeNull();
  });
});

describe("edad", () => {
  it("calcula la edad cumplida, contando si ya pasó el cumpleaños", () => {
    expect(edad({ anio: 2008, mes: 12, dia: 18 }, HOY)).toBe(18);
    expect(edad({ anio: 2008, mes: 12, dia: 19 }, HOY)).toBe(17);
    expect(edad({ anio: 1995, mes: 3, dia: 21 }, HOY)).toBe(31);
  });

  it("deduce el siglo: 08 es 2008 y 74 es 1974", () => {
    expect(buscarMRZ(td1("081218"), HOY)!.nacimiento.anio).toBe(2008);
    expect(buscarMRZ(td1("740812"), HOY)!.nacimiento.anio).toBe(1974);
  });
});
