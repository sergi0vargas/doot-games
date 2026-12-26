# Los premios de la familia

Autor Sergio Vargas

Abre [la ficha](http://127.0.0.1:3000/game/family-awards) o [crea una sala](http://127.0.0.1:3000/host/family-awards) en la instalación local. Sustituye el puerto 3000 si tu servidor usa otro. Se recomienda jugar con tres personas o más.

## Cómo jugar

1. El anfitrión elige entre 3 y 12 nominaciones. La partida inicial propone 6 rondas de 25 segundos. También se puede desactivar el reloj.
2. La pantalla muestra un título y una pregunta. Para el premio «Inspector oficial de la nevera», pregunta «¿Quién vuelve a abrir la nevera a ver si apareció algo nuevo?».
3. Al abrir la votación, cada participante elige a otra persona o pulsa **Pasar esta nominación** y confirma. Si alguien se incorpora tarde, podrá participar desde su primera ronda habilitada.
4. El anfitrión revela los votos acumulados por cada persona nominada. Todos los que compartan el primer lugar reciben el título. Si nadie vota, el premio queda sin entregar.
5. **Resultados finales** muestra la ceremonia. En el celular se resaltan los títulos propios. **Volver a jugar** conserva la sala y avanza por las 42 nominaciones del juego integrado. Al agotarlas vuelve al inicio. Las partidas editadas conservan sus rondas.

## Decisiones de integración

El bloque `familyaward` toma una copia de los participantes al preparar cada ronda. Descarta los votos propios y los identificadores ajenos a esa lista. El bloque `mostlikely` conserva su clasificación acumulada y sus reglas originales.

El anfitrión procesa cada papeleta para el recuento. Las vistas públicas muestran solo totales y la ceremonia conserva los títulos otorgados, las preguntas y sus ganadores. Mantén abierta la pestaña del anfitrión. Como en los otros juegos con contenido generado según los participantes, recargarla durante la partida puede devolver la sala al inicio.

## Prueba de aceptación

Con cuatro jugadores, selecciona tres nominaciones y verifica que nadie pueda elegirse a sí mismo. En la primera, reparte los votos dos a dos. En la segunda, hagan que todos pasen. En la tercera, voten tres por la misma persona y desconecten su celular antes de revelar. Deben aparecer dos títulos, uno compartido y otro para quien se desconectó. Al repetir, debe salir una nominación distinta.

Desde la raíz del proyecto, con la web local activa y Chromium instalado, ejecuta la simulación. Usa un intercambio de mensajes en memoria y no requiere una sala pública.

```sh
BASE_URL=http://127.0.0.1:3000 node scripts/partidas-co.mjs family-awards
pnpm test packages/games/src/games/family-awards apps/web/app/utils/idiomas.test.ts
pnpm typecheck
```

Queda probar la legibilidad en un televisor y la conexión de celulares reales con una familia.
