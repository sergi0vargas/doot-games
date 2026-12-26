# ¿Quién escribió eso?

Autor Sergio Vargas

Abre [la ficha](http://127.0.0.1:3000/game/who-wrote-that), [crea una sala](http://127.0.0.1:3000/host/who-wrote-that) o [personaliza las preguntas](http://127.0.0.1:3000/editor/who-wrote-that). Si usas otro puerto, cambia el 3000 de los enlaces.

## Cómo se juega

Se recomienda jugar con tres o más personas. El anfitrión elige entre una y cinco preguntas de las 35 disponibles en español de Colombia e inglés. Se proponen dos preguntas por partida. Con cinco participantes se pueden leer hasta diez anécdotas. **Volver a jugar** conserva el grupo y toma las siguientes preguntas del banco integrado.

1. **Escritura.** El anfitrión pulsa **Recibir respuestas**. Cada participante tiene 60 segundos para contar un recuerdo de hasta 180 caracteres sin firmarlo. Puede elegir **Pasar sin compartir**. Hay que confirmar el envío en ambos casos. Un borrador pendiente queda fuera al cerrar la escritura.
2. **Revisión.** Al empezar la votación, Doot baraja las historias. El anfitrión puede revisar cada texto en una ventana aparte, omitirlo o mostrarlo. Si proyectas, comparte solo la pestaña del juego. Con la pantalla completa duplicada, el grupo podría ver la ventana de revisión.
3. **Deducción.** Cada celular puede elegir a otra persona o pasar. Quien escribió esa anécdota recibe un aviso para guardar el secreto y espera. El anfitrión ve cuántas respuestas llegaron y decide cuándo revelar.
4. **Revelación.** La pantalla anuncia la autoría y el total de aciertos. Cada acierto suma un punto. Cuando se termina la lectura se pasa a la siguiente pregunta o al marcador final. Si nadie envía una historia o se omiten todas, la partida sigue sin sumar puntos.

## Qué se comparte

El anfitrión recibe los textos confirmados. La lista completa de historias con sus autores se mantiene en su navegador. Los celulares reciben la lista de candidatos y cada uno recibe los identificadores de sus propias historias. La pantalla del juego y los demás celulares ven una historia aprobada por turno. Al revelar se anuncia solo la autoría de ese turno. El marcador final incluye puntajes y número de historias reveladas.

Este anonimato corresponde a la interfaz de juego. Los mensajes pasan por el servicio de salas de Doot y no hay una garantía de confidencialidad frente a quienes tengan acceso técnico al tráfico de la sala. Evita escribir información sensible. Mantén abierta la pestaña del anfitrión, pues recargarla puede reiniciar la partida. Un jugador puede volver con el mismo código y nombre para recuperar su estado.

## Prueba de aceptación

Usa cinco participantes. Envía dos textos idénticos, uno con tildes y uno para omitir. Comprueba que un texto en blanco quede bloqueado y confirma el pase del quinto participante. Revisa y omite la historia elegida. Deben quedar tres historias, con tres autores distintos. Durante la primera votación, recarga el celular del autor y el de alguien que ya votó. Vuelve a entrar con los mismos nombres. Verifica que el primero siga fuera de la votación y que el segundo conserve su elección.

La prueba de navegador simula los mensajes de la sala en memoria y comprueba también una revancha sin envíos confirmados. Ejecuta los comandos desde la raíz del repositorio con la aplicación local y Chromium disponibles.

```sh
BASE_URL=http://127.0.0.1:3000 node scripts/partidas-co.mjs who-wrote-that
pnpm test packages/games/src/games/who-wrote-that apps/web/app/utils/idiomas.test.ts apps/web/app/utils/judge-source.test.ts
pnpm typecheck
```

Queda probar la lectura con celulares físicos y verificar que el televisor solo proyecte la pestaña del juego.
