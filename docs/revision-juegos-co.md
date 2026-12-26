# Revisión de los juegos en español de Colombia

Autor Sergio Vargas

## Alcance comprobado

Se revisaron los textos incluidos en los juegos y las plantillas, incluidas las instrucciones, las preguntas, las opciones y los mensajes de partida. Se adaptaron cuatro preguntas de vocabulario de Pilla la mentira para que se puedan resolver en español. Las opciones originales en inglés siguen disponibles en las partidas creadas en ese idioma.

La prueba automatizada recorre las 44 fichas en español, cambia a inglés y vuelve a español. Comprueba los títulos, las descripciones y, en los 36 juegos con portada, la carga de la imagen y los metadatos para compartir. Abre las salas de espera en español a 1440 × 900, busca expresiones en inglés y detecta desbordamientos horizontales. Durante ese recorrido se bloquea la conexión a las salas públicas.

En una prueba aparte se jugó una ronda de «¿Qué prefieres?» con dos navegadores conectados, anfitrión en español y jugador en inglés. También se comprobó que una edición propia sobreviva al cambio de idioma. Los nombres, las respuestas de los jugadores, los archivos que suben y los recursos de terceros conservan su contenido.

## Partidas completas con jugadores simulados

Se usó [partidas-co.mjs](../scripts/partidas-co.mjs) para abrir un anfitrión y tres sesiones independientes de Chromium por juego. En Los premios de la familia también participó Nico desde una cuarta sesión. Para ¿Quién escribió eso? se usaron cinco sesiones con Nico y Eva. En El ADN familiar entraron seis participantes, una de ellas a partir de la tercera pregunta. En Dos verdades y una mentira se usaron seis celulares y se reconectaron dos durante la votación. En El tribunal familiar se probaron cuatro papeles con una salida durante la defensa. La sesión sugerida encadenó tres juegos con tres celulares y una reconexión. Lina, Mateo y Camila entraron por el formulario, eligieron opciones, escribieron respuestas, dibujaron o votaron según cada juego. El simulador intercambia mensajes CLASP en memoria. No ocupa salas públicas ni mide la latencia de una conexión real.

Se eligió la duración más corta que ofrecía cada sala y se avanzó hasta el resultado. La columna central registra la partida simulada. La última columna propone comprobaciones adicionales, incluidas rutas que no se activaron en la simulación. Una partida no cubre todas las preguntas, minijuegos, variantes o desenlaces aleatorios.

En los tres juegos con narración, el simulador registra cada texto y el idioma que Doot entrega a la API de voz, y simula el inicio y el fin de la lectura. Se revisaron tanto la presentación como la despedida. El acento real, la pronunciación, la mezcla con música y la sincronización con un televisor requieren una prueba de escucha en el equipo de destino.

En una ejecución completa de los tres juegos, Chromium recibió 109 fragmentos de voz con el código `es-CO`. Fueron 68 en Responde o muere, 28 en Batalla de robots y 13 en Micrófono abierto. La cantidad cambia con las preguntas, los turnos y los resultados. Se corrigió la introducción de Micrófono abierto para que el narrador lea directamente el tema. Al repetir Responde o muere también se comprobaron los estados del tablero final y el texto del ganador.

Se corrigieron las consignas creadas al votar, los títulos de los resultados, los plurales en los empates y las etiquetas accesibles de temporizadores, escalas, dibujos y controles. El archivo [emulator-es-CO.json](../apps/web/public/emulator-es-CO.json) contiene los textos para el menú integrado de Arcade retro. El motor y la interfaz interna de las ROM provienen de terceros. El navegador de prueba denegó el permiso para mantener la pantalla encendida, sin impedir el funcionamiento de los controles.

En la carrera se simuló la pérdida de señal de los controles tras la salida. Los tres karts terminaron con piloto automático. Para Arcade retro se generó una ROM de diagnóstico de NES en memoria. Dos controles debían oprimir A para que el fondo cambiara de gris a verde. El tercer jugador vio el mensaje de sala llena. La prueba cubre el emulador y sus controles, no el contenido de otros archivos ROM.

### Cómo repetir las partidas

Con la aplicación compilada en el puerto 3000, Node 24 y Chromium de Playwright, ejecuta desde la raíz del repositorio uno de estos comandos. El primero recorre el catálogo. El segundo imprime las pantallas y narraciones de los tres juegos con voz. Se necesita internet para cargar el motor de EmulatorJS en Arcade retro.

```sh
node scripts/partidas-co.mjs
VERBOSE=1 node scripts/partidas-co.mjs quiz-or-die open-mic circuit-cypher
```

Para revisar solo un juego, usa su identificador al final del comando. Por ejemplo, `node scripts/partidas-co.mjs sketch-spot`. La prueba alerta sobre expresiones en inglés detectadas en las partidas anteriores. Una revisión humana sigue siendo necesaria para frases nuevas o traducciones que suenen poco naturales.

## Juegos con portada propia

| Abrir en la aplicación local | Partida simulada | Prueba adicional |
| --- | --- | --- |
| [El tribunal familiar](http://127.0.0.1:3000/game/family-court) | Cuatro jugadores y cuatro casos | Revisar el empate, el relevo voluntario, la salida de la defensa y el acta. [Reglas y pruebas](tribunal-familiar.md). |
| [Dos verdades y una mentira](http://127.0.0.1:3000/game/two-truths) | Seis jugadores, tres mentiras reveladas y un turno omitido | Comprobar los borradores, los pases, el bloqueo del autor y los puntos por engañar. [Reglas y pruebas](dos-verdades-y-una-mentira.md). |
| [El ADN familiar](http://127.0.0.1:3000/game/family-dna) | Seis jugadores, cuatro temas y seis preguntas | Revisar empates, pases, ingresos tardíos, coincidencias exclusivas, bases insuficientes y revancha. [Reglas y pruebas](adn-familiar.md). |
| [¿Quién escribió eso?](http://127.0.0.1:3000/game/who-wrote-that) | Cinco jugadores, tres historias reveladas, una omitida y un pase | Comprobar textos idénticos, tildes, revisión en otra ventana, reconexión, marcador y revancha sin respuestas. [Reglas y pruebas](quien-escribio-eso.md). |
| [Los premios de la familia](http://127.0.0.1:3000/game/family-awards) | 3 nominaciones, cuatro jugadores, dos premios y una revancha | Verificar el empate, el pase colectivo y la desconexión de quien gana antes de revelar. [Reglas y pruebas](premios-de-la-familia.md). |
| [¿Me conoces?](http://127.0.0.1:3000/game/know-me) | 4 rondas, tres jugadores y empate a 200 puntos | Revisar que solo quien tiene el turno responda por sí mismo, que la pantalla oculte las elecciones hasta revelar y que pasar anule el turno sin penalización. [Reglas y pruebas](me-conoces.md). |
| [Duelo de ocurrencias](http://127.0.0.1:3000/game/quip-clash) | 2 rondas | Enviar dos remates y comprobar el duelo, la votación y el desempate si lo hay. |
| [Historias disparatadas](http://127.0.0.1:3000/game/mad-libs) | 2 rondas | Completar los espacios y leer la historia. Revisar artículos, género y número. |
| [Divide al grupo](http://127.0.0.1:3000/game/split-room) | 2 rondas | Completar un dilema y comparar los votos por sí y por no. |
| [Pilla la mentira](http://127.0.0.1:3000/game/fib-finder) | 2 rondas | Mezclar mentiras con la respuesta correcta y revisar la revelación. Buscar las preguntas adaptadas sobre bandada, cardumen, cordero y virgulilla. |
| [Dibuja y vota](http://127.0.0.1:3000/game/sketch-spot) | 2 rondas | Comparar la consigna del celular con los dibujos que aparecen al votar. |
| [Batalla de robots](http://127.0.0.1:3000/game/circuit-cypher) | 3 batallas y premiación | Activar la voz. Escuchar la presentación, las rimas de los dos robots y el anuncio del ganador. |
| [¿Esa no te la sabías?](http://127.0.0.1:3000/game/what-you-didnt-know) | 3 rondas | Revelar las opciones por etapas y verificar que la respuesta conserve su posición. |
| [Siglas locas](http://127.0.0.1:3000/game/backronym) | 2 rondas | Formar una frase con las iniciales propuestas y comprobar que se mantenga al votar. |
| [Micrófono abierto](http://127.0.0.1:3000/game/open-mic) | 1 tema, 3 chistes y votación | Activar la voz y escuchar el ejemplo, la presentación y el remate que escribió el jugador. |
| [Mente colectiva](http://127.0.0.1:3000/game/hivemind) | 3 rondas | Enviar respuestas iguales y distintas y revisar qué coincidencias suman puntos. |
| [¿Quién es más probable que…?](http://127.0.0.1:3000/game/most-likely) | 3 rondas | Votar por una persona y verificar que su nombre aparezca intacto en el resultado. |
| [Casi le atinas](http://127.0.0.1:3000/game/ballpark) | 3 rondas | Probar cifras por encima y por debajo del valor correcto. Revisar unidades y distancia. |
| [El impostor](http://127.0.0.1:3000/game/faker) | 2 rondas | Comparar las pistas privadas de un jugador y del impostor. Revisar la acusación y el resultado. |
| [Verdad o foto](http://127.0.0.1:3000/game/truth-or-share) | 3 turnos de verdad con reacciones | Responder, pasar y probar una foto de prueba. Verificar la consigna y las reacciones. |
| [Responde o muere](http://127.0.0.1:3000/game/quiz-or-die) | 3 preguntas, sótano y huida | Activar la voz. Revisar la introducción, el sótano, la ruleta con VIVE y MUERE y la despedida. |
| [Escribe la respuesta](http://127.0.0.1:3000/game/type-the-answer) | 3 rondas | Probar respuestas con y sin tilde y revisar la solución y las variantes aceptadas. |
| [¿Qué prefieres?](http://127.0.0.1:3000/game/would-you-rather) | 3 rondas | Abrir la sala en español y entrar en inglés. Elegir una opción y comprobar el resultado y la persistencia del idioma al recargar. |
| [De mejor a peor](http://127.0.0.1:3000/game/tier-list) | 1 tablero completo | Mover una opción de nivel y comprobar la clasificación de S a D. |
| [¿Más o menos?](http://127.0.0.1:3000/game/over-under) | 3 rondas | Elegir un lado y revisar la comparación y la unidad al revelar la cifra. |
| [Basta](http://127.0.0.1:3000/game/categories) | 2 rondas | Completar las categorías con la letra asignada y revisar la validación de palabras repetidas. |
| [La encuesta dice](http://127.0.0.1:3000/game/survey) | 3 rondas | Enviar respuestas populares y comprobar su posición y puntaje en el tablero. |
| [En la escala](http://127.0.0.1:3000/game/spectrum) | 3 rondas | Probar ambos extremos y el centro de la escala y comparar con el resultado del grupo. |
| [Apuesta](http://127.0.0.1:3000/game/wager) | 3 rondas | Acertar y fallar una apuesta y comprobar que la variación del puntaje tenga el signo correcto. |
| [Historia en cadena](http://127.0.0.1:3000/game/story-chain) | 3 rondas | Pasar una frase al siguiente jugador y comprobar la historia completa, incluidas las tildes. |
| [Teléfono roto con dibujos](http://127.0.0.1:3000/game/doodle-chain) | 5 rondas | Alternar entre texto y dibujo y comprobar el orden de los turnos en la revelación. |
| [En sintonía](http://127.0.0.1:3000/game/wavelength) | 6 rondas | Comparar el punto secreto con la escala pública y verificar el resultado de la pista. |
| [Bingo](http://127.0.0.1:3000/game/bingo) | Cartón de 3 × 3 y primer bingo | Comparar lo que canta el anfitrión con las casillas de dos cartones y verificar el aviso de bingo. |
| [Haz tu pronóstico](http://127.0.0.1:3000/game/call-it) | 1 pronóstico y resolución | Cerrar los pronósticos y confirmar el resultado desde la pantalla del anfitrión. |
| [Arcade retro](http://127.0.0.1:3000/game/retro-arcade) | ROM de prueba, 2 mandos y sala llena | Probar la carga de un archivo propio y la asignación de controles. El contenido de la ROM conserva su idioma. |
| [Carrera de karts](http://127.0.0.1:3000/game/pit-party) | 2 vueltas y clasificación | Elegir pista, acelerar desde el celular y revisar la cuenta regresiva, las vueltas y el podio. |

## Plantillas

| Abrir en la aplicación local | Partida simulada | Prueba adicional |
| --- | --- | --- |
| [Adivina](http://127.0.0.1:3000/game/guess) | 3 rondas | Mostrar una pregunta con imagen y comprobar que se destaque la opción correcta al revelar. |
| [Califica](http://127.0.0.1:3000/game/rate) | 3 rondas | Cambiar entre números, letras y niveles. Comparar las etiquetas del celular y del tablero. |
| [Encuesta](http://127.0.0.1:3000/game/poll) | 3 rondas | Votar por dos opciones distintas y comparar el conteo al cerrar la encuesta. |
| [Ordena](http://127.0.0.1:3000/game/rank) | 2 rondas | Cambiar el orden en el celular y comprobar el orden final del grupo. |
| [Dibuja](http://127.0.0.1:3000/game/draw) | 3 rondas | Dibujar, borrar un trazo y enviar. Revisar la galería en la pantalla principal. |
| [Pulsador](http://127.0.0.1:3000/game/buzzer) | 3 rondas | Oprimir el pulsador en dos celulares y comprobar el aviso de quién acertó primero. |
| [Adivina y califica](http://127.0.0.1:3000/game/votebox) | 6 rondas | Completar las dos fases y verificar el paso de la pregunta a la calificación. |
| [Personalizado](http://127.0.0.1:3000/game/custom) | 2 rondas | Combinar una pregunta y una votación. Cambiar de idioma y verificar que se conserve el texto propio. |

## Recursos visuales

Las 36 portadas en español se guardan en [covers/es-CO](../apps/web/public/covers/es-CO). También hay una [captura del editor](../apps/web/public/home-editor-co.jpg) y una [vista previa para compartir](../apps/web/public/og-co.png). Para regenerarlas, inicia la aplicación local con la versión actual del editor, ejecuta `node scripts/portadas-co.mjs` y vuelve a compilar. Verifica que los títulos largos quepan en las tarjetas y que al elegir inglés vuelvan los originales.

El [plan de localización](plan-localizacion.md) incluye los comandos para repetir las pruebas.
