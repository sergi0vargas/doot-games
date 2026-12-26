# Plan de Doot en español de Colombia

Autor Sergio Vargas

## Objetivo

Usar español de Colombia (es-CO) en la primera visita. Permitir inglés (en) por navegador y recordar la elección. El anfitrión decide el idioma de las preguntas incluidas en la partida. Los controles de cada celular siguen la preferencia de ese dispositivo. Se conservan las respuestas, nombres y contenidos que creen los usuarios.

## Orden de implementación

1. Definir el idioma de cada visita, renderizar la página inicial en el servidor en ese idioma, agregar el selector y persistir la preferencia. Probar dos navegadores simultáneos.
2. Traducir navegación, portada, búsqueda, fichas, creación, cuenta y administración. Revisar ayudas, campos, títulos, accesibilidad, mensajes de validación y metadatos.
3. Traducir sala de espera, entrada por código, controles de TV y celular, votaciones, resultados y reconexión. Respetar los códigos de sala y los datos internos.
4. Adaptar los 36 juegos del catálogo y las ocho plantillas. Revisar en especial el vocabulario de Colombia, los juegos de palabras, las respuestas aceptadas, los espacios para completar, las unidades y las pistas de audio. Mantener el contenido original en inglés.
5. Revisar visualmente a 360 px, escritorio y televisor. Jugar en ambos idiomas, alternar el selector, recargar, crear un juego propio y comprobar que el texto se conserve. Revisar también las portadas con texto incrustado y los mensajes generados por el servidor.
6. Después de la validación local, preparar un piloto con la [guía de Oracle](oracle-es.md). Comprobar ARM64, HTTPS, copia y restauración de SQLite, QR desde otra red y dependencia de CLASP. El despliegue es una etapa separada.

## Criterios editoriales

Usar tuteo, «celular», «sala», «anfitrión», «puntaje» y «ronda». Preferir frases breves para botones y preguntas naturales en Colombia. Mantener las marcas, identificadores, enlaces y nombres propios que correspondan. Las traducciones automáticas locales sirven como borrador y requieren revisión en contexto.

## Pruebas de aceptación

- Con una sesión limpia comprobar el atributo de idioma del documento, los textos de inicio y una partida en español.
- Elegir English, navegar y recargar. Abrir otra sesión limpia y confirmar que siga en español.
- Comparar las composiciones originales y traducidas. Verificar índices de respuesta, cantidad y orden de opciones, marcadores, identificadores, tiempos y puntajes.
- Entrar desde otro navegador, votar, revelar, avanzar, recargar y comprobar resultados en ambos idiomas.
- Ejecutar las pruebas de Vitest, verificación de tipos y compilación de producción. Registrar por separado los servicios externos que no se probaron.

## Estado de la versión local

La copia de trabajo es un clon local de Doot en la rama `main`. El remoto `origin` sigue apuntando al repositorio original. No se ha creado un fork en GitHub ni se han publicado los cambios.

- La portada y el acceso por código ofrecen español de Colombia e inglés. La cookie `doot-language` conserva la elección durante un año. Si no existe o su valor es inválido, se usa español. Para iniciar una partida en otro idioma, elige el idioma antes de abrir la sala.
- El [catálogo](../apps/web/app/i18n/es-CO.json) relaciona los textos originales con el español. El contenido integrado se adapta al abrir una partida o crear un juego. Una edición posterior del usuario se conserva al cambiar el idioma del editor. El texto que aún no tenga traducción se muestra en su versión original.
- Las pruebas automáticas cubren los 44 juegos y plantillas del registro, los marcadores de texto, los índices de las respuestas y los formatos de configuración. La prueba de navegador usa una sala de «¿Qué prefieres?» y la plantilla de trivia de Colombia. La validación estructural no comprueba el sentido de todas las respuestas ni equivale a jugar cada título de principio a fin.
- La [revisión juego por juego](revision-juegos-co.md) cubre los 36 juegos y las ocho plantillas. Incluye pruebas para las tres narraciones, el vocabulario de las partidas y las imágenes en ambos idiomas. La voz colombiana tiene prioridad entre las voces locales compatibles. Se completaron sesiones simuladas de los 44 juegos y plantillas. Queda escuchar la voz en equipos reales y verificar las variantes aleatorias y las pantallas de televisor.
- Antes de publicar hay que adaptar las referencias a doot.games y sus servicios a la instalación real. Los mensajes imprevistos de servicios externos pueden aparecer en su idioma original.

## Cómo repetir las pruebas

Desde la raíz del repositorio, usa Node 24 y pnpm con las dependencias instaladas. Las tres últimas pruebas requieren Chromium de Playwright y la aplicación en el puerto indicado. Arcade retro descarga el emulador desde su servidor. La última prueba también necesita conexión al servicio de salas. Utiliza solo datos de prueba.

```sh
pnpm exec vitest run apps/web/app/utils/idiomas.test.ts
pnpm test
pnpm -r run typecheck
pnpm --filter @doot-games/web build
BASE_URL=http://127.0.0.1:3000 node scripts/revision-juegos.mjs
BASE_URL=http://127.0.0.1:3000 node scripts/partidas-co.mjs
BASE_URL=http://127.0.0.1:3000 node scripts/idiomas-smoke.mjs
```

Las pruebas opcionales de almacenamiento S3 y la integración directa con el servidor CLASP requieren configuración externa. La prueba de navegador sí utiliza la conexión de la aplicación a las salas. La compilación local de producción para Mac con Apple Silicon puede requerir copiar el paquete nativo `@libsql/darwin-arm64` a `apps/web/.output/server/node_modules/@libsql/` después de compilar.
