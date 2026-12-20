# Guía de estilo de las cartas

Esta guía es la "voz" del juego. Cualquier carta nueva, escrita por nosotros o generada con la
skill `generador-de-cartas`, tiene que pasar por aquí.

## 1. Tono

- **Dominicano de verdad**: se habla como en un bonche entre panas, no como un libro ni como una
  traducción del inglés.
- **Directo y con chercha**: la carta tiene que provocar un "¡diablo!" o una carcajada al leerla.
- **Morboso pero no cruel**: pica, incomoda y calienta, pero no humilla a nadie por su cuerpo, su
  orientación, su color ni su dinero.
- **Corto**: máximo unas 25 palabras. Se lee en voz alta con un jumo encima.
- **Tú, no usted**. Y sin género cuando se pueda: "la persona", "alguien de aquí", "{otro}".

## 2. Glosario dominicano que usamos

| Palabra | Significado | Ejemplo en carta |
|---|---|---|
| teteo | fiesta, juerga | "lo más vergonzoso que has hecho en un teteo" |
| bonche | junte, fiesta entre panas | "el bonche de hoy" |
| romo | ron | "el jefe del romo" |
| una fría | una cerveza bien fría | "ve y busca una fría" |
| jumo | borrachera | "con un jumo encima" |
| jendío | borracho, prendido | "yo no estoy jendío" |
| pana | amigo/a | "la pareja de un pana" |
| klk | "¿qué lo que?", saludo | "mándale un klk" |
| vaina | cosa, asunto | "prohibido decir *vaina*" |
| un chin | un poquito | "aunque sea un chin" |
| bulto | mentira para presumir | "el bulto más grande que has dicho" |
| tigueraje | picardía, calle | "¿cuánto tigueraje tienes para el coqueteo?" |
| pariguayo/a | sin gracia, que no sabe vacilar | "la excusa más pariguaya" |
| pique | coraje, enojo | "cuando tiene un pique" |
| chercha | relajo, vacilón | "esto es pura chercha" |
| tapón | tráfico | "dijiste que estabas en el tapón" |
| colmado | tienda de barrio | "perderse camino al colmado" |
| cuartos | dinero | "por cuartos o por un regalo" |
| pegar cuernos | ser infiel | "¿has pegado cuernos?" |
| rapar | tener sexo (vulgar, solo nivel 4) | "tu mejor rapada" |
| singar | tener sexo (vulgar, solo nivel 4) | "para singarte a alguien" |

En el juego las cartas salen **todas mezcladas**, así que las palabras vulgares (singar, rapar…) se pueden usar en cualquier carta. Una carta vulgar o sexual se marca con nivel 3 o 4 para que valga más tragos.

## 3. Niveles (intensidad)

El jugador no escoge nivel: todo sale mezclado. El nivel de cada carta solo decide cuántos tragos vale (de 1 a 3) y sirve para que el banco esté equilibrado.

| Nivel | Nombre | Qué entra | Qué no entra |
|---|---|---|---|
| 1 | 🧊 Coqueto | Coqueteo, chisme suave, vergüenzas, primeras citas | Sexo explícito |
| 2 | 🌶️ Picante | Crushes, cuernos, ex, celos, contacto leve (masaje, bailar pegado) | Sexo explícito |
| 3 | 🔥 Caliente | Sexo, fantasías, besos, quitarse una prenda | Descripciones gráficas |
| 4 | 😈 Sin filtro | Lo más morboso: tríos, juguetes, lap dance, ropa interior | Nada ilegal ni sin consentimiento |

## 4. Reglas que ninguna carta puede romper

1. **Nada con menores**, ni en broma.
2. **Consentimiento**: si una carta toca a otra persona, esa persona puede decir que no sin
   penalidad. El juego además respeta los límites que cada jugador marcó al empezar (ver etiquetas).
3. **Nada con terceros que no están jugando**: no mandar fotos, no exponer chats ajenos, no acosar
   a ex. Un "klk" o un like viejo es el máximo.
4. **Nada peligroso**: nada de manejar, mezclar sustancias, fuego o retos físicos de riesgo.
5. **El trago es un sorbo**: 1 trago = 1 sorbo. Nunca "fondo blanco" como castigo normal.
6. **Siempre hay salida**: quien no toma alcohol cumple una penitencia (`penitencias.csv`).

## 5. Etiquetas (para respetar los límites)

| Etiqueta | Se marca cuando la carta… |
|---|---|
| `sexo` | habla de sexo o de experiencias íntimas |
| `ex` | habla de exparejas |
| `celos` | puede crear celos entre parejas presentes |
| `contacto` | implica tocar a otra persona |
| `beso` | implica besar a otra persona |
| `ropa` | implica quitarse o cambiarse ropa |
| `redes` | implica el celular, chats, fotos o redes sociales |
| `cuerpo` | habla del cuerpo propio o ajeno |
| `dinero` | habla de dinero |

## 6. Variables dentro del texto

| Variable | Se reemplaza por |
|---|---|
| `{jugador}` | quien tiene el turno |
| `{otro}` | otro jugador al azar (respetando sus límites) |
| `{otro2}` | un segundo jugador al azar, distinto de `{otro}` (requiere `3+`) |
| `{derecha}` | quien está sentado a la derecha (el siguiente en la lista) |
| `{izquierda}` | quien está sentado a la izquierda (el anterior en la lista) |
| `{frente}` | quien está al frente (con 2 jugadores es el otro; con 3 no existe) |
| `{pareja}` | la pareja de quien tiene el turno (solo cartas del modo Parejas) |

Requisitos (`requiere`): `3+` (mínimo 3 jugadores), `pareja` (modo Parejas) y `todos`
(la carta involucra a toda la sala: no sale si alguien tiene ese límite).

**Hombre y mujer.** Si la carta junta a personas con besos, contacto o sexo, márcala con `beso`,
`contacto`, `sexo` o `cuerpo`: el juego solo junta ahí a hombre con mujer o a mujer con mujer. Por
eso las etiquetas tienen que estar bien puestas. Prefiere `{otro}` para lo íntimo (siempre encuentra
a alguien que pueda) y no escribas cartas «de todos» íntimas en las que los demás se tocan entre sí.
Escribe sin género («esa persona», «bésale») para que sirva con cualquiera.

**Los retos que involucran a otros jugadores son los más divertidos**: cuando se pueda, nombra a
alguien de la sala (`{derecha}`, `{frente}`, `{otro}`…) en vez de un reto para uno solo.
