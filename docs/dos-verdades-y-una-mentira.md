# Dos verdades y una mentira

Autor Sergio Vargas

Abre [la ficha](http://127.0.0.1:3000/game/two-truths), [crea una sala](http://127.0.0.1:3000/host/two-truths) o [personaliza las ideas](http://127.0.0.1:3000/editor/two-truths). Si usas otro puerto, cambia el 3000 de los enlaces.

## Cómo se juega

Reúne a tres o más personas. El anfitrión elige de una a tres rondas. Cada ronda combina una fase de escritura y una de votación con un turno por cada trío confirmado. Para un grupo grande se recomienda empezar con una sola ronda. Hay 27 ideas en español de Colombia e inglés. Sirven de inspiración y cada quien puede escribir sobre otro tema.

1. Pulsa **Recibir respuestas**. Durante 90 segundos cada participante puede escribir tres frases diferentes sobre sí mismo, de hasta 110 caracteres cada una. Hay que marcar la inventada y confirmar. También se puede confirmar **Pasar sin compartir**. Un borrador queda fuera aunque esté completo.
2. Al empezar la votación, Doot mezcla el orden de los autores y las tres frases de cada persona. El anfitrión ve quién sigue y elige **Mostrar frases** o **Pasar turno**. Puede descartar el turno hasta antes de revelar, incluso si ya llegaron votos.
3. Cada participante, salvo quien escribió las frases, elige A, B o C y confirma, o pasa. Quien dejó la escritura en blanco también puede votar. La pantalla cuenta las respuestas, incluidos los pases. El anfitrión puede revelar aunque falten votos.
4. Pulsa **Revelar mentira** para ver la letra correcta y los votos por frase. Quien acierta gana un punto. Por cada voto equivocado, el autor gana un punto. Los pases, las ausencias y los turnos descartados valen cero.
5. Pulsa **Siguiente turno** para avanzar. Al final se muestran la tabla y el número de mentiras reveladas. **Volver a jugar** conserva el grupo, reinicia los puntos y toma nuevas ideas del mazo integrado.

## Ejemplo y equilibrio

Si Lina escribe «Tuve un pato», «Sé tocar el piano» y «Me encanta el ajiaco», puede marcar la primera. Después de mezclar, «Tuve un pato» puede aparecer como opción C. Si tres personas eligen C, otra elige A y una pasa, las tres primeras ganan un punto cada una y Lina suma uno.

Cada voto válido reparte un punto. En una ronda completa con 20 participantes, cada persona puede ganar hasta 19 puntos al engañar al resto y otros 19 al acertar en los demás turnos. Con todos los votos se reparten 380 puntos en total. El turno propio pesa tanto como todos los aciertos posibles en los turnos de los demás. Pasar al escribir reduce el máximo personal porque se renuncia al turno propio.

## Privacidad durante la partida

El anfitrión recibe las frases confirmadas y sus marcas a través del servicio de salas. Su navegador mantiene la lista y las soluciones. Los demás celulares reciben solo las tres frases del turno abierto y la identidad del autor. La solución y los totales de esa votación se publican al revelar. El marcador final omite las frases y las claves. La privacidad de la interfaz no garantiza confidencialidad frente a quien tenga acceso técnico al tráfico de la sala. Evita datos sensibles.

Mantén abierta la pestaña del anfitrión. Si un celular se desconecta, vuelve con el mismo código y nombre para recuperar el turno y el voto confirmado.

## Pruebas

Con seis celulares, envía cuatro tríos, confirma un pase y deja un borrador. Omite un autor y alterna la mentira entre las tres posiciones originales de los otros tríos. Comprueba que el autor no pueda votar y que antes de revelar solo aparezca el número de respuestas. Reconecta al autor y a alguien que haya confirmado su voto. Reproduce el ejemplo del marcador y repite la partida dejando un trío completo sin confirmar. Debe ser posible llegar a los resultados sin abrir ninguna votación.

Desde la raíz del proyecto, con la aplicación local y Chromium disponibles, ejecuta los siguientes comandos.

```sh
BASE_URL=http://127.0.0.1:3000 node scripts/partidas-co.mjs two-truths
pnpm test packages/games/src/games/two-truths apps/web/app/utils/idiomas.test.ts apps/web/app/utils/judge-source.test.ts
pnpm typecheck
```

La prueba de navegador usa una sala simulada en memoria. La prueba de puntuación reproduce dos rondas de 20 participantes. Queda validar los tiempos y la legibilidad con celulares físicos y un televisor.
