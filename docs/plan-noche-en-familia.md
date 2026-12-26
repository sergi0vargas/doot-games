# Plan de desarrollo de Noche en familia

Autor Sergio Vargas

## Punto de partida

[¿Me conoces?](me-conoces.md) ya permite elegir entre seis modos o combinar categorías. Los otros cinco juegos están implementados. Los seis se encuentran en Inicio y en [Explorar → Noche en familia](http://127.0.0.1:3000/explore?category=family). Se puede iniciar la [sesión sugerida](http://127.0.0.1:3000/host/session?category=family) con tres juegos y un solo código de sala.

| Orden propuesto | Juego | Experiencia que aporta | Complejidad estimada |
| --- | --- | --- | --- |
| 1 | [Los premios de la familia](premios-de-la-familia.md) · Implementado | Nominaciones y ceremonia de cierre | Baja a media |
| 2 | [¿Quién escribió eso?](quien-escribio-eso.md) · Implementado | Anécdotas anónimas y deducción | Media |
| 3 | [El ADN familiar](adn-familiar.md) · Implementado | Afinidades entre participantes | Media a alta |
| 4 | [Dos verdades y una mentira](dos-verdades-y-una-mentira.md) · Implementado | Historias y engaños por turnos | Media |
| 5 | [El tribunal familiar](tribunal-familiar.md) · Implementado | Improvisación y veredictos | Alta |

## 1. Los premios de la familia

- [x] Preparar 42 nominaciones amables con títulos en español de Colombia e inglés. Por ejemplo, «¿Quién dice que ya va saliendo cuando todavía está en pijama?» otorga el premio «Ministro de la impuntualidad».
- [x] Evaluar `mostlikely` y separar las reglas en el bloque `familyaward`. Cada celular vota por otra persona o pasa. La pantalla presenta el premio con los votos agregados y permite compartir un premio en caso de empate.
- [x] Cerrar con una ceremonia que reparta títulos y permita repetir con otro grupo de nominaciones.

**Prueba de aceptación completada en [Chromium con una sala simulada](premios-de-la-familia.md).** Con cuatro personas, provocar un empate, una ronda sin votos y una desconexión. Verificar que no se identifique a los votantes ni se entregue un premio sin votos.

## 2. ¿Quién escribió eso?

- [x] Pedir una anécdota breve con una de 35 preguntas, por ejemplo, «¿Cuál fue tu travesura más ingeniosa?». Dar la opción de pasar y permitir al anfitrión omitir textos antes de mostrarlos.
- [x] Reutilizar la recogida de texto y la derivación de rondas. Mezclar las respuestas y mantener la relación entre texto y autor en el anfitrión hasta la revelación.
- [x] Mostrar una respuesta por turno. El resto intenta identificar al autor. Dar un punto por acierto y excluir al autor de su propia votación.

**Prueba de aceptación completada con [cinco celulares simulados](quien-escribio-eso.md).** Enviar dos textos idénticos, una respuesta vacía y otra con tildes. Verificar la autoría por identificador, las abstenciones, la reconexión y el momento de la revelación.

## 3. El ADN familiar

- [x] Usar 330 preguntas de preferencias en 15 temas para que todos respondan sobre sí mismos. Calcular coincidencias por pareja sobre las preguntas que ambos contestaron.
- [x] Mostrar la proporción y su base, por ejemplo «7 de 10 respuestas en común». Presentar los resultados como coincidencias de esa partida y evitar diagnósticos o etiquetas de personalidad.
- [x] Destacar coincidencias exclusivas por tema y exigir al menos cinco preguntas contestadas por ambos integrantes para comparar una pareja.

**Prueba de aceptación completada con [seis celulares simulados](adn-familiar.md).** Verificar coincidencia total, ninguna coincidencia, empates, ingresos tardíos y parejas sin respuestas compartidas. Evitar porcentajes cuando falten datos.

## 4. Dos verdades y una mentira

- [x] Recoger tres afirmaciones por participante y pedirle marcar en privado cuál es inventada.
- [x] Barajar las afirmaciones sin perder la clave. El autor observa mientras los demás votan. Permitir saltar un turno.
- [x] Probar un punto por detectar la mentira y un punto para el autor por cada voto que logre engañar. Revisar el equilibrio con grupos grandes.

**Prueba de aceptación completada con [seis celulares simulados y una prueba de puntuación con 20 participantes](dos-verdades-y-una-mentira.md).** Variar la posición de la mentira. Confirmar que la clave no se entregue antes de revelar, que el autor no vote y que un envío incompleto no bloquee al grupo.

## 5. El tribunal familiar

- [x] Escribir casos ficticios de humor cotidiano, como la desaparición del último pedazo de torta. Evitar conflictos reales y castigos obligatorios.
- [x] Rotar los papeles de acusado, defensa y jurado. Empezar con defensa oral y tiempo controlado por el anfitrión.
- [x] Recoger votos del jurado, resolver empates con un veredicto divertido y permitir pasar o reasignar papeles.

**Prueba de aceptación completada con [cuatro celulares simulados](tribunal-familiar.md).** Jugar con cuatro participantes, simular la salida de la defensa y comprobar que el anfitrión pueda continuar, cerrar y avanzar.

## Integración de la colección

- [ ] Validar cada propuesta con una familia antes de ampliar su banco. Anotar si las instrucciones se entienden sin ayuda, qué rondas generan conversación y dónde se frena la partida.
- [x] Registrar cada juego en catálogo y editor con portada, reglas y textos en español de Colombia e inglés. Probar en ventanas de celular y pantalla grande simuladas.
- [x] Crear la sección **Noche en familia** y una sesión sugerida con ¿Me conoces?, ¿Quién escribió eso? y Los premios de la familia. Mantener el mismo código de sala durante toda la sesión.
- [x] Probar el cambio de idioma en la categoría y la sesión completa con tres celulares simulados y una reconexión. Verificar que las respuestas empiecen vacías al cambiar de juego.
- [ ] Repetir con celulares físicos y un televisor. Revisar el idioma de los celulares al reconectar con una preferencia distinta.

## Paseo por Colombia y sonido de concurso

En la sala de **¿Me conoces?** o **El ADN familiar**, elige **Paseo por Colombia** para alternar diez preguntas de cada destino. Para jugar solo con Bogotá, Chocontá o Barranquilla, abre las categorías y pulsa **Solo esta** junto al destino. Los demás juegos familiares mezclan los temas locales en su banco habitual.

En **Explorar → Noche en familia → Trivia de Colombia**, elige **Adivina**, **Pulsador**, **Apuesta**, **Escribe la respuesta**, **¿Esa no te la sabías?** o **Responde o muere**. Pulsa **Jugar trivia de Colombia**. En Responde o muere se cambia la fase de preguntas y se conserva la final propia del juego.

El [banco en español](../apps/web/app/templates/trivia-colombia.md) incluye 24 preguntas sobre Bogotá, 18 sobre Chocontá, 24 sobre Barranquilla y 54 de Colombia en general. Cada nivel tiene 40 preguntas. La [sala de Adivina](http://127.0.0.1:3000/host/guess?trivia=colombia) empieza con 12 preguntas, cuatro por nivel. Puedes elegir **Fácil**, **Intermedio**, **Difícil** o **Todos los niveles** y ajustar la cantidad según el juego.

La sala conserva el sorteo al recargar la pestaña. **Volver a jugar** avanza por la baraja y vuelve a mezclar las opciones. Con 12 preguntas y todos los niveles se pueden jugar diez partidas seguidas sin repetir preguntas en la misma sala. Al cambiar de sala se hace un sorteo independiente. Para personalizar la partida, usa **Editar una selección al azar**. Si modificas las rondas, se respeta tu edición. En una sesión de varios juegos, activa **Trivia de Colombia** para compartir la baraja entre los juegos de preguntas compatibles.

Para probar, selecciona tres preguntas de nivel intermedio, recarga la sala y comprueba que conserva el nivel y la cantidad. Juega dos veces seguidas con el mismo código y revisa que aparezcan seis preguntas distintas. En el editor, cambia una pregunta y comprueba que al jugar se conserva el cambio. Con la web local activa puedes simular los seis formatos en Chromium.

```sh
TRIVIA_CO=Difícil FAST_SHOW=1 node scripts/partidas-co.mjs guess buzzer type-the-answer what-you-didnt-know wager quiz-or-die
```

Entre las referencias para comprobar las respuestas están [Bogotá](https://bogota.gov.co/que-hacer/recreacion-y-deporte/lugares-para-visitar-el-fin-de-semana), [el Museo del Oro](https://enciclopedia.banrepcultural.org/index.php?title=Balsa_muisca), [la estación de Chocontá](https://www.mintic.gov.co/portal/historico/w3-article-12581.html), [el Gran Malecón](https://barranquilla.gov.co/descubre/conoce-a-barranquilla/sitios-de-interes/gran-malecon) y [el estadio Metropolitano](https://visit.barranquilla.gov.co/planes/estadio-metropolitano). También se pueden consultar [Turismo de Cundinamarca](https://www.detour.cundinamarca.gov.co/cities/choconta), [la Ruta Güecha](https://regioncentralrape.gov.co/animate-a-realizar-un-paseo-inolvidable-por-la-ruta-guecha-de-biciregion/), [el Carnaval de Barranquilla](https://carnavaldebarranquilla.org/tradicion/) y [Parques Nacionales Naturales](https://www.parquesnacionales.gov.co/nuestros-parques/pnn-serrania-de-chiribiquete/).

Con **Efectos de sonido en esta pantalla** activo, el reloj del anfitrión marca un tic por segundo, dos desde los diez segundos restantes y cuatro desde los tres. En las votaciones por historia, por trío de frases y por caso, el reloj sugiere 20 segundos. Al llegar a cero el anfitrión sigue pudiendo recibir votos y revelar cuando quiera.

Para probar, espera hasta el final de una votación y escucha la aceleración. En la siguiente, cierra antes de tiempo y comprueba que el tic cese. Repite con efectos desactivados y con **Jugar sin límite de tiempo**. Comprueba que los celulares permanezcan en silencio. Para simular el ritmo del jurado y el selector con Chromium, ejecuta con la web local activa.

```sh
TEST_CLOCK=1 FAMILY_MODE=colombia-trip node scripts/partidas-co.mjs family-court know-me
```
