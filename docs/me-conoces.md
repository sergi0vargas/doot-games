# ¿Me conoces?

Autor Sergio Vargas

Abre [la ficha del juego](http://127.0.0.1:3000/game/know-me) en la instalación local de Doot. Si el servidor usa otro puerto, cambia el 3000 en los enlaces. La [sala](http://127.0.0.1:3000/host/know-me) admite dos o más participantes. Con dos, los aciertos suman para ambos y el juego es cooperativo. Con tres o más se pueden diferenciar los puntajes.

## Banco de preguntas

Hay 530 preguntas distintas en español de Colombia e inglés. Los veinte temas originales tienen 25 preguntas cada uno y los tres destinos tienen diez cada uno. Todas ofrecen tres opciones. Las de psicología exploran preferencias cotidianas. El [plan de Noche en familia](plan-noche-en-familia.md) incluye [Los premios de la familia](premios-de-la-familia.md), [¿Quién escribió eso?](quien-escribio-eso.md), [El ADN familiar](adn-familiar.md), [Dos verdades y una mentira](dos-verdades-y-una-mentira.md) y [El tribunal familiar](tribunal-familiar.md).

## Modos de juego

| Modo | Temas | Preguntas disponibles |
| --- | --- | ---: |
| Toda la familia | Relaciones, humor, infancia, antojos, Colombia, Si yo fuera…, historias, viajes, poderes, situaciones imposibles, sueños y vejez, más los tres destinos | 330 |
| Paseo por Colombia | Bogotá, Chocontá y Barranquilla | 30 |
| Solo risas | Humor, situaciones imposibles, manías, superpoderes, Si yo fuera… y vejez | 150 |
| Conectemos | Relaciones, psicología, infancia, historias familiares, sueños y lo que nunca decimos | 150 |
| Sin tanta pena | Vergüenzas, confesiones, personalidad secreta, manías, gustos ocultos y vida de millonario | 150 |
| Sorpréndeme | Cinco categorías elegidas al azar entre las 23. **Volver a sortear** cambia la mezcla | 80 a 125 |

Los modos comparten preguntas. **A mi gusto** permite editar la selección de cualquier modo. Para habilitar todo el banco, abre **Categorías elegidas** y pulsa **Seleccionar todas**. Para jugar un solo tema, usa **Solo esta**.

| Categoría | Ejemplo |
| --- | --- |
| Relaciones personales | ¿Cómo le subo el ánimo a un amigo después de un día pesado? |
| Para reírnos | Si mis zapatos sonaran a cada paso, ¿qué sonido elegiría? |
| Psicología cotidiana | ¿Qué me ayuda a calmar los nervios antes de algo importante? |
| Recuerdos de infancia | En el recreo, ¿a qué saldría corriendo a jugar? |
| Penas y vergüenzas | ¿Qué me daría más pena mandar al chat equivocado? |
| Si fuera millonario | Si ganara la lotería, ¿qué compraría primero? |
| Gustos y antojos | ¿Qué podría comer a diario sin aburrirme? |
| Confesiones inocentes | ¿Qué excusa daría para evitar una reunión? |
| Situaciones imposibles | ¿Cuál sería mi papel en un apocalipsis zombi? |
| Cuando sea viejito | ¿Qué tipo de abuelo o abuela sería? |
| Personalidad secreta | ¿Qué hago cuando me quedo a solas en casa? |
| Muy colombiano | En un paseo de olla, ¿de qué me encargo? |
| Mis manías | ¿Qué ruidito me acaba la paciencia? |
| Si yo fuera… | Si fuera un animal, ¿cuál reflejaría mi personalidad? |
| Sueños pendientes | ¿Qué estudiaría si tuviera un año libre? |
| Historias familiares | ¿Qué día en familia me encantaría volver a vivir? |
| Viajes y aventuras | ¿Qué sería lo primero que olvidaría empacar? |
| Superpoderes | ¿Qué poder usaría para ahorrarme oficios en casa? |
| ¿Qué prefiero ocultar? | ¿Qué gusto mío sorprendería a todos? |
| Lo que nunca decimos | ¿Qué detalle valoro más de lo que digo? |
| Un día en Bogotá | ¿Cómo subiría a Monserrate? |
| De paseo por Chocontá | ¿Cómo me comería unas fresas en Chocontá? |
| Una tarde en Barranquilla | ¿Qué me dejaría horas en el Gran Malecón? |

## Cómo jugar

1. Elige el modo en la sala de espera. Una sala nueva empieza en **Toda la familia** con ocho preguntas. En **Preguntas por partida**, elige de 4 a 50 sin superar la cantidad de preguntas disponibles. El máximo se ajusta a la selección.
2. Cada participante entra desde su navegador. En cada ronda, una persona responde por sí misma y el resto intenta adivinar su elección. Cada quien selecciona una opción y confirma. La pantalla compartida muestra el nombre de la persona del turno y oculta las elecciones hasta revelar.
3. Al revelar, cada acierto vale 100 puntos. Quien respondió por sí mismo recibe 100 si alguien acertó. Los números junto a las opciones cuentan únicamente las predicciones.
4. Cualquiera puede pasar. Si la persona del turno pasa o se queda sin responder, nadie suma. Pueden aprovechar la pausa para contar una anécdota antes de avanzar.

El juego alterna los temas y no repite preguntas dentro de la partida. Usa **Volver a jugar** para avanzar por las preguntas del tema con el mismo grupo. Con **Nueva sala** se genera otro código y un sorteo independiente. El anfitrión puede recargar la sala de espera en la misma pestaña y conservar la selección. En una sesión de varios juegos se pueden elegir los temas antes de empezar. El selector solo se aplica al banco integrado, sin reemplazar las rondas editadas o guardadas.

El [editor](http://127.0.0.1:3000/editor/know-me) permite personalizar el tema, la pregunta, entre dos y cuatro opciones y el tiempo. También se puede agregar el bloque a una partida personalizada. El idioma del anfitrión determina el contenido integrado. El idioma de cada dispositivo controla sus botones.

## Pruebas

Desde la raíz, con las dependencias instaladas, ejecuta las dos primeras pruebas. Las pruebas de navegador necesitan Chromium y el servidor local en BASE_URL. La simulación intercambia mensajes en memoria.

```sh
pnpm exec vitest run packages/games/src/games/know-me/know-me.test.ts apps/web/app/utils/idiomas.test.ts
pnpm typecheck
BASE_URL=http://127.0.0.1:3000 node scripts/revision-juegos.mjs
BASE_URL=http://127.0.0.1:3000 node scripts/partidas-co.mjs know-me
BASE_URL=http://127.0.0.1:3000 FAMILY_MODE=surprise node scripts/partidas-co.mjs know-me
BASE_URL=http://127.0.0.1:3000 FAMILY_TOPICS=childhood node scripts/partidas-co.mjs know-me
BASE_URL=http://127.0.0.1:3000 FAMILY_TOPICS=humor,psychology node scripts/partidas-co.mjs know-me
```

Las pruebas cubren las 23 categorías por separado, los seis modos, las combinaciones originales y varias mezclas grandes. Para repetir las simulaciones, usa family, laughs, connect, bold o surprise en FAMILY_MODE. Para comprobar el selector manualmente, elige 50 preguntas y deja solo infancia. La cantidad debe bajar a 25. Recarga la sala y verifica que el tema y la cantidad se conserven. Activa humor y verifica que puedas elegir 50 de nuevo.

La simulación juega cuatro rondas. En la primera y la tercera todos coinciden, en la segunda cada quien escoge una opción distinta y en la última pasa la persona del turno. Los tres deben terminar con 200 puntos.

Para validar en familia, abre una sala con tres dispositivos, uno en inglés. Verifica que el nombre cambie de turno, que las preguntas estén en el idioma del anfitrión y que los controles sigan la preferencia de cada celular. Prueba un acierto y un fallo en la misma ronda. Comprueba que solo dos participantes reciban 100 puntos. Evita recargar la pantalla anfitriona durante la partida, pues los turnos se asignan al comenzar cada ronda y esta modalidad vuelve a la sala al recargar.
