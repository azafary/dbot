# Verificación de edad con la cédula y monetización

> Investigación del 18 de diciembre de 2026.
> **Estado:** la verificación con cédula ya está hecha como prototipo **opcional** (ver 1.6). La
> monetización empieza por transferencias (sección «Apoya a Teteo» en los créditos, pendiente de datos).

## Resumen

- **El QR de la cédula no sirve**: la JCE lo describe como «información encriptada del portador»,
  para «dispositivos autorizados». No podemos leer la fecha de nacimiento de ahí.
- **Lo que sí sirve es la zona MRZ** (las 3 líneas de letras y `<<<` abajo en el reverso). La tienen
  **las dos cédulas**: la de 2014 (válida hasta el 31 de marzo de 2027) y la nueva de 2026. Es el mismo
  estándar internacional de los pasaportes (ICAO 9303, formato TD1) e incluye la **fecha de nacimiento
  con dígito de control**. Se puede leer con la cámara del celular, dentro de la web, gratis y sin
  enviar nada a ningún servidor.
- **Límite honesto**: escanear una cédula prueba que hay un documento de un mayor de edad delante de
  la cámara, no que quien juega sea su dueño (alguien puede usar la cédula de su hermano mayor). Para
  eso hace falta selfie + comparación de cara, que ya es un servicio pagado.
- **Monetizar es posible, pero no con lo típico**: Apple no acepta juegos de tragos; Stripe, PayPal,
  Paddle y Lemon Squeezy prohíben vender contenido digital de temática sexual; Google AdSense no
  acepta texto sexual explícito. Además, **el plan gratis de Vercel no permite uso comercial**.
- **Lo más viable en RD**: baraja física con código para la app, alianzas con bares y eventos, y
  paquetes premium cobrados por transferencia o link de pago local.

---

## 1. Verificación de edad con la cédula

### 1.1 Qué trae la cédula dominicana

| | Cédula 2014 (vigente hasta 31/03/2027) | Cédula nueva (desde abril 2026) |
|---|---|---|
| QR | Sí, **cifrado** («información encriptada del portador») | Sí, para «dispositivos autorizados» |
| Código de barras | Horizontal con el número de cédula, y uno vertical | No se detalla |
| **MRZ (3 líneas)** | **Sí** | **Sí** («similar al de los pasaportes») |
| Chip | No | Sí, sin contacto (estándar ICAO) |
| Fecha de nacimiento | Impresa al frente y en la MRZ | Grabada con láser y en la MRZ |

Fuentes: anuncio oficial de la JCE sobre el formato de 2014 y nota de Diario Libre sobre la cédula de
2026 (ver al final).

**¿Y el chip?** El navegador solo puede leer etiquetas NFC sencillas (y solo en Chrome de Android). Leer
el chip de un documento ICAO requiere una app nativa, y Apple no acepta juegos de tragos en su tienda.
Queda descartado.

### 1.2 Cómo se lee la MRZ (formato TD1)

```
Línea 1:  I<DOM<número de documento + control><datos opcionales>
Línea 2:  AAMMDD + control | sexo | vencimiento AAMMDD + control | nacionalidad | ... | control general
Línea 3:  APELLIDOS<<NOMBRES
```

- La **fecha de nacimiento** son los 6 primeros caracteres de la línea 2 (`AAMMDD`), seguidos de un
  **dígito de control** (pesos 7-3-1). Si la cámara lee mal un número, el dígito de control no cuadra y
  se pide otro intento. Eso también descarta MRZ inventadas a mano.
- El siglo se deduce: si `AA` es mayor que el año actual (26), es 19AA; si no, 20AA.
- El mismo lector sirve para **pasaportes** (formato TD3, 2 líneas de 44), útil para extranjeros.

### 1.3 Cómo lo haríamos en la app

1. En la pantalla de +18, un botón **«Verificar con mi cédula»**: se abre la cámara trasera con un
   recuadro donde va la parte de abajo del reverso de la cédula.
2. Cada medio segundo se recorta esa franja y se lee con **Tesseract.js** (OCR de código abierto que
   corre dentro del navegador) con un modelo entrenado para la letra de la MRZ (OCR-B, solo A-Z, 0-9 y `<`).
3. Cuando los dígitos de control cuadran, se calcula la edad. Si tiene 18 o más, ese celular queda
   **verificado** y se guarda solo eso («verificado el 18/12/2026»). La imagen, el nombre y el número
   de cédula **nunca se guardan ni se envían**.
4. **Modo sala**: cada celular verifica a su dueño. El anfitrión puede exigir que todos estén
   verificados antes de empezar. Los que juegan sin celular se verifican en el celular que los maneja.
5. Si la cámara falla o la persona no quiere, se decide entre: (a) dejar la confirmación de siempre
   («Tengo 18 o más») o (b) modo estricto, sin verificación no se juega.

**Costo**: gratis (Tesseract.js es de código abierto). El modelo pesa unos pocos MB y solo se descarga
al abrir el escáner.
**Precisión**: no hay estudios recientes de Tesseract.js con MRZ; los dígitos de control evitan
aceptar lecturas malas. Hay que probarlo con cédulas reales (con permiso de sus dueños).
**Alternativas pagadas** más precisas: Dynamsoft MRZ Scanner o BlinkID de Microblink (licencias).

### 1.6 Lo que ya está hecho (prototipo)

- Pantalla de +18: **«Verificar con mi cédula»** (opcional) o «Tengo 18 o más».
- **Cámara**: recuadro guía con la franja de la MRZ; lee cada ~0.35 s y acepta cuando **dos lecturas
  seguidas** dan la misma fecha con los dígitos de control correctos.
- **Foto** (si la cámara no abre o no hay permiso): prueba varias zonas y la endereza ±4° y ±8°.
- Si es mayor: «✓ Verificado» y el inicio muestra «Edad verificada con cédula». Si es menor: no entra.
- Se guarda solo la fecha de verificación. Nada de la imagen, el nombre ni el número de cédula.
- Código: `app/src/verificacion/mrz.ts` (lectura y dígitos de control, con pruebas),
  `app/src/verificacion/lector.ts` (OCR) y `app/src/pantallas/Verificar.tsx` (pantalla).
- Pruebas: tarjetas ficticias generadas con letra OCR-B. Con cámara simulada y con foto: mayor de edad
  aceptado, menor rechazado. Fotos «malas» (torcida 3° y 6°, borrosa, oscura, con ruido, con reflejo,
  pequeña y todo junto): 8 de 8 leídas. **Falta probar con cédulas reales.**
- Pendiente si se quiere: hacerla obligatoria, y en sala que el anfitrión exija que todos estén verificados.

### 1.4 Si se quiere comprobar que la persona es la dueña de la cédula

Hace falta **selfie con prueba de vida + comparación con la foto del documento**. Servicios como Didit
lo ofrecen (lista: ~0.33 US$ por verificación completa; plan gratis con 10 US$ de crédito mensual para
organizaciones con correo de empresa). Para un juego gratis de fiesta es caro y espanta a la gente;
solo tendría sentido si se cobra.

### 1.5 Ley y privacidad

- La **Ley 172-13** de protección de datos personales aplica a cualquier tratamiento de datos. Al leer
  la cédula **solo dentro del celular, sin guardar ni enviar nada**, el riesgo es mínimo, pero hay que:
  avisar qué se lee y para qué, pedir consentimiento, y publicar una página de **Términos y Privacidad**.
- Recomendación: no leer ni mostrar el nombre ni el número de cédula; solo la fecha de nacimiento.

---

## 2. Monetización

### 2.1 Lo que NO sirve (o es muy riesgoso)

| Vía | Problema |
|---|---|
| App Store (Apple) | Desde junio de 2026 la regla 4.3(b) llama a los juegos de tragos «de baja calidad»; insistir puede costar la cuenta. |
| Google Play | No permite presentar de forma favorable el beber en exceso o como competencia. |
| Google AdSense | No permite «texto sexual explícito». El alcohol se permite, pero con pocos anunciantes. |
| Stripe | Probablemente no acepta comercios con base en RD (solo pagos salientes a cuentas de RD), y prohíbe contenido «para gratificación sexual». |
| PayPal | Prohíbe vender «bienes o contenido digital de orientación sexual». |
| Paddle / Lemon Squeezy | Prohíben contenido sexual de cualquier tipo. |

**Ojo**: el plan **Hobby (gratis) de Vercel es solo para uso personal y no comercial**. El día que el
juego cobre (o tenga anuncios), hay que pasar a Vercel Pro (20 US$/mes) o mudarlo a otro hosting.

### 2.2 Lo que sí es viable en República Dominicana

1. **Baraja física de Teteo** (la más prometedora):
   - Una edición impresa con las mejores cartas, vendida por Instagram/WhatsApp, con entrega y pago por
     transferencia, efectivo o link de pago del banco.
   - Cada caja trae un **código QR** que desbloquea en la app un paquete exclusivo de cartas.
   - Los productos físicos no dependen de las reglas de las pasarelas internacionales para contenido digital.
2. **Alianzas con bares, discotecas y eventos**:
   - «Noche de Teteo»: el local paga por una sala con su logo y cartas sobre el local, y pone el QR en las mesas.
   - También despedidas de soltera, cumpleaños y eventos privados.
   - Se cobra con factura y transferencia, como cualquier servicio.
   - Si entra una marca de alcohol, revisar las normas dominicanas de publicidad de bebidas alcohólicas.
3. **Paquetes premium con código**:
   - Ideas de paquetes: «Despedida de soltera», «Navidad dominicana», «Parejas nivel 2», «Bachata y dembow»…
   - Se venden por transferencia o con un **link de pago local** (AZUL, CardNET) a nombre de un
     negocio registrado. Comisión aproximada de 1.5 % a 6 %, según la modalidad.
   - Técnicamente hace falta una tabla de códigos en Supabase (ya tenemos el proyecto).
4. **Propinas** («Invítame un trago»): un botón con los datos de transferencia. Ingreso bajo, pero cero riesgo.

### 2.3 Orden recomendado

1. **Ahora**: créditos y contacto en la app (hecho), página de Términos y Privacidad, y medir cuánta
   gente juega.
2. **Cuando haya tracción**: paquetes premium por código + baraja física (preventa por Instagram para
   no imprimir a ciegas).
3. **Después**: alianzas con locales y eventos.
4. Antes de cobrar el primer peso: pasar a Vercel Pro (o mudar el hosting) y registrar el negocio.

---

## Fuentes

- JCE, formato de la cédula 2014: https://jce.gob.do/Noticias/junta-central-electoral-presenta-formalmente-el-nuevo-formato-de-la-cedula-de-identidad-y-electoral
- Diario Libre, nueva cédula 2026: https://www.diariolibre.com/politica/jce/2025/12/18/asi-es-la-nueva-cedula-dominicana/3381558
- Vigencia de la cédula actual: https://www.diariolibre.com/politica/jce/2026/03/06/la-junta-central-electoral-establece-vigencia-de-cedula-de-identidad/3460074
- Lector MRZ en el navegador con Tesseract.js: https://dev.to/ilhannegis/browser-based-passport-mrz-reader-with-tesseractjs-655
- Dynamsoft MRZ Scanner (comercial): https://www.dynamsoft.com/mrz-scanner/docs/web/introduction/
- Didit, precios: https://didit.me/blog/new-pricing-november-2026/
- Ley 172-13: https://phlaw.com/es/ley-172-13-sobre-proteccion-de-datos-personales/
- Stripe, negocios restringidos: https://stripe.com/legal/restricted-businesses
- Stripe, pagos salientes a RD (2026): https://docs.stripe.com/changelog/clover/2026-02-25/cross-border-payouts-new-countries
- PayPal, contenido de orientación sexual: https://www.paypal.com/us/cshelp/article/HELP384
- Lemon Squeezy, productos prohibidos: https://docs.lemonsqueezy.com/help/getting-started/prohibited-products
- Google, contenido sexual (editores): https://support.google.com/publisherpolicies/answer/10400657?hl=en
- Vercel, uso justo (Hobby no comercial): https://vercel.com/docs/limits/fair-use-guidelines
- Comisiones por tarjeta en RD: https://revistamercado.do/market-brief/finanzas/cuanto-le-cuesta-a-un-negocio-en-rd-aceptar-pagos-con-tarjeta-las-comisiones-que-paga-por-venta/
