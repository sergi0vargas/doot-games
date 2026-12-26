# El ADN familiar

Autor Sergio Vargas

Abre [la ficha](http://127.0.0.1:3000/game/family-dna), [organiza una partida](http://127.0.0.1:3000/host/family-dna) o [personaliza las preguntas](http://127.0.0.1:3000/editor/family-dna). Cambia el puerto 3000 si usas otra instalación.

## Cómo jugar

Se necesitan dos personas para formar una pareja. El anfitrión elige entre 5 y 20 preguntas. La sala propone 10, con 20 segundos por pregunta y la posibilidad de apagar el reloj. En cada celular, elige tu propia respuesta o pulsa **Pasar esta pregunta** y confirma. Al revelar, la pantalla muestra un conteo por opción y el celular indica cuántas personas más respondieron igual.

### Modos y preguntas

Hay 330 preguntas con tres opciones en español de Colombia e inglés. Se seleccionaron 280 del banco de ¿Me conoces? y se escribieron 50 para Música y cine y Tardes libres. Los tres destinos aportan diez preguntas cada uno. Los otros doce temas aportan 25 cada uno.

| Modo | Temas |
| --- | --- |
| Un poco de todo | Los 15 temas del juego |
| Paseo por Colombia | Bogotá, Chocontá y Barranquilla |
| Planes de fin de semana | Gustos y antojos, Viajes y aventuras, Música y cine, Tardes libres |
| Recuerdos en familia | Recuerdos de infancia, Relaciones personales, Historias familiares, Muy colombiano |
| ¿Y si…? | Sueños pendientes, Superpoderes, Para reírnos, Si fuera millonario |
| A mi gusto | El anfitrión combina uno o varios temas |

El sorteo intercala temas. **Volver a jugar** conserva la sala y continúa por las preguntas de la selección hasta agotar el banco. Las versiones personalizadas en el editor conservan las preguntas del creador.

## Cómo leer el tablero

Cada pareja tiene su propia base de comparación. Por ejemplo, si ambos contestaron 7 preguntas y eligieron lo mismo en 5, el tablero muestra **71 % · 5 de 7 respuestas en común**. Se excluyen las preguntas anteriores a la llegada de cualquiera de los dos, las abstenciones y las respuestas ausentes o inválidas.

- Desde cinco preguntas contestadas por ambos, el tablero ordena las parejas por su proporción exacta. Un empate comparte puesto aunque las bases sean distintas.
- Con menos de cinco, se indica cuántas preguntas contestaron ambos sin asignarles porcentaje ni puesto. Así se distingue una pareja que respondió diferente en todo de otra que aún no pudo compararse.
- Abre **Coincidencias por tema** para ver los conteos. Cuando al menos tres personas respondieron y solo dos eligieron una opción, se destaca en qué tema ocurrió.
- En el celular, **Mis coincidencias** filtra el tablero sin cambiar los puestos. **Todas las parejas** recupera la vista general.

Las cifras describen las elecciones de esta partida. El nombre del juego es una metáfora lúdica y los datos carecen de interpretación genética o psicológica.

## Prueba de aceptación

En la simulación, seis personas juegan seis preguntas de Planes de fin de semana. Lina y Mateo coinciden en las seis. Camila responde distinto a los dos en todas. Nico pasa una pregunta y coincide tres veces con Lina y tres con Mateo. Esas dos parejas empatan con un 60 %. Dani solo responde las dos primeras. Eva llega para la tercera, de modo que ella y Dani no comparten ninguna pregunta. Comprueba el desglose por tema, la vista personal y la revancha.

Desde la raíz del proyecto, con la web local y Chromium disponibles, ejecuta lo siguiente.

```sh
BASE_URL=http://127.0.0.1:3000 node scripts/partidas-co.mjs family-dna
pnpm test packages/games/src/games/family-dna apps/web/app/utils/idiomas.test.ts
pnpm typecheck
```

La prueba de navegador intercambia los mensajes de la sala en memoria. Falta comprobar la conexión de celulares reales y la legibilidad en el televisor familiar.
