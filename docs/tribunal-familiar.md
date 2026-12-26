# El tribunal familiar

Autor Sergio Vargas

Abre [Noche en familia](http://127.0.0.1:3000/explore?category=family), [crea una sala](http://127.0.0.1:3000/host/family-court) o [edita los casos](http://127.0.0.1:3000/editor/family-court). Si usas otro puerto, sustituye el 3000 en los enlaces.

## Cómo se juega

Reúne a tres o más personas. El anfitrión elige entre uno y ocho casos de un banco de 32 en español de Colombia e inglés. Se proponen cuatro para que en un grupo de cuatro todos pasen una vez por el banquillo y una vez por la defensa. Cada revancha continúa el mazo.

1. La pantalla presenta un caso ficticio, por ejemplo «¿Quién se comió el último pedazo de torta y dejó el plato vacío en la nevera?». Los celulares muestran el papel de cada persona.
2. El acusado inventa una coartada en voz alta. Quien lo defiende puede inventarse un testigo o una prueba. El reloj indica el tiempo transcurrido. El anfitrión decide cuándo pasar a la votación.
3. Cualquiera de los dos puede pulsar **Ceder mi papel**. El anfitrión escoge a un integrante del jurado como reemplazo con el selector de nombres. También puede cambiar el reparto si alguien sale sin avisar. Si faltan participantes o nadie quiere actuar, pulsa **Saltar caso**.
4. Al pulsar **Abrir votación** se fija el reparto. Cada integrante del jurado puede votar **Culpable**, **Inocente** o pasar. El anfitrión ve cuántas respuestas llegaron. El reloj sugiere 20 segundos y deja la votación abierta al llegar a cero. Puede pulsar **Dar veredicto** sin esperar a los ausentes.
5. Gana la opción con más votos. Un empate se atribuye a un gemelo invisible. Si nadie vota por una opción, el jurado se va por un helado. Un caso saltado queda archivado aunque ya hubiera votos. El acta final muestra los veredictos y totales sin identificar a los votantes. No hay puntos ni castigos.

## Prueba de aceptación

Con cuatro celulares, haz que el primer jurado empate. En el segundo caso, pide un relevo y comprueba que el anfitrión deba elegir suplente o saltar el caso. En el tercero, desconecta a la defensa y reasigna el papel. Basta con que vote la otra persona conectada del jurado. En el cuarto, salta el caso. Comprueba los cuatro veredictos en el acta y pulsa **Volver a jugar** para ver otro caso.

## Sesión de Noche en familia

En [la categoría](http://127.0.0.1:3000/explore?category=family) se pueden abrir los seis juegos por separado. [Jugar los tres](http://127.0.0.1:3000/host/session?category=family) encadena ¿Me conoces?, ¿Quién escribió eso? y Los premios de la familia. Al terminar cada partida, pulsa **Siguiente juego**. Se conservan el código y los jugadores. Las respuestas se reinician al cambiar de juego.

## Pruebas automáticas

Desde la raíz del proyecto con la aplicación local y Chromium disponibles, ejecuta los siguientes comandos.

```sh
BASE_URL=http://127.0.0.1:3000 node scripts/partidas-co.mjs family-court family-session
BASE_URL=http://127.0.0.1:3000 node scripts/revision-juegos.mjs
pnpm test packages/games/src/games/family-court apps/web/app/utils/idiomas.test.ts
pnpm typecheck
```

El simulador intercambia mensajes en memoria. Queda validar en una reunión real la legibilidad en el televisor y el tiempo que necesita cada familia para improvisar.
