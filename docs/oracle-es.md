# Doot en español y despliegue en Oracle Cloud

Autor Sergio Vargas

## Probar en el Mac

Desde la raíz del clon, con Node 22 o 24 y pnpm 10.10.0, ejecuta estos comandos si el servidor está detenido.

```sh
pnpm install --frozen-lockfile
mkdir -p apps/web/.data
pnpm dev --host 127.0.0.1 --port 3000
```

Abre [la trivia en español](http://127.0.0.1:3000/editor/custom?seed=trivia-es).
Pulsa **Jugar ahora** y abre la [portada](http://127.0.0.1:3000/) en otra ventana.
Escribe el código, elige un nombre y entra con **Entrar al juego**. En la primera ventana
pulsa **Empezar partida** y **Abrir votación**. En la segunda elige Medellín y confirma con
**Confirmar respuesta**. Espera a que se cierre la votación y pulsa **Revelar**. Verifica el puntaje y pasa de ronda.
El enlace de 127.0.0.1 solo funciona en el Mac. En una instalación pública, abre la
misma ruta en el dominio HTTPS y prueba el QR con un celular.

La [plantilla editable](../apps/web/app/templates/trivia-es.md) usa el
[formato Markdown de Doot](markdown-games.md). Se traducen las preguntas y las opciones.
Conserva los nombres de campos, los tipos de ronda y la marca `(correct)`.
La interfaz se abre en español de Colombia. El selector permite volver al inglés.
Esta plantilla contiene preguntas propias en español y las conserva al cambiar el
idioma del editor. Consulta el [plan de localización](plan-localizacion.md).

## Oracle Cloud Infrastructure

Revisa la [cuota Always Free](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm)
disponible en la región principal. Una VM Ubuntu ARM64 de tipo VM.Standard.A1.Flex
con 2 OCPU, 8 GB de RAM y disco de arranque de 50 GB es una configuración inicial
si hay cuota y capacidad. Comprueba el costo estimado antes de crearla. Oracle puede
recuperar máquinas inactivas. Guarda copias de SQLite fuera de la máquina.

### Inicialización de la VM

Para una VM nueva con **Canonical Ubuntu 24.04 Minimal aarch64**, pega el contenido de
[`docker/oracle-init.sh`](../docker/oracle-init.sh) en **Advanced options → Management →
Paste cloud-init script** al crearla. Instala los paquetes de Ubuntu y habilita Docker.
Si ya creaste la VM sin el script, ejecútalo desde la raíz del proyecto en el Mac
con `ssh -i ~/.ssh/doot_varios_oci ubuntu@IP_PUBLICA 'sudo sh -s' < docker/oracle-init.sh`.
Reemplaza `IP_PUBLICA` por la IP de la instancia.

Comprueba desde el Mac que el arranque terminó, que la arquitectura sea `aarch64`
y que Docker, Compose y Buildx respondan. Ejecuta los comandos de Docker en la VM
con `sudo` si tu usuario no tiene acceso al socket.

```sh
ssh -i ~/.ssh/doot_varios_oci ubuntu@IP_PUBLICA \
  'cloud-init status --wait && uname -m && sudo docker info --format "{{.Architecture}}" && sudo docker compose version && sudo docker buildx version'
```

Si cambia tu IP de salida, actualiza el origen de SSH en la lista de seguridad
de la subred al nuevo valor con máscara `/32`. No abras el puerto 22 a todo internet.

### Despliegue de la aplicación

1. Prepara una VM con Docker Engine, Compose v2 y OpenSSL. Apunta el registro A de
   un dominio a la IP pública. Permite TCP 80 y 443 en la red de OCI y en la VM.
   Limita SSH a tu IP. El puerto 3000 queda accesible solo desde la VM.
2. Copia el árbol de trabajo local, incluidos los archivos nuevos. Excluye
   `.git`, `.env`, `node_modules`, `.data`, `.nuxt` y `.output`. El repositorio original
   de GitHub carece de estos cambios locales.
3. En la raíz del proyecto en la VM, crea un archivo `.env` privado con los valores
   siguientes, sustituye el dominio y el correo y pega como clave la salida de
   `openssl rand -hex 32`. Aplica `chmod 600 .env`. No compartas ese archivo.

```dotenv
DOOT_DOMAIN=juegos.example.org
DOOT_ADMIN_EMAILS=admin@example.org
SESSION_PASSWORD=
```

4. Para administrar la instancia con el correo reservado, configura también
   `RESEND_API_KEY` y `MAIL_FROM` con un remitente verificado. Crea tu cuenta y
   completa el restablecimiento de contraseña para verificar el correo. Sin correo
   configurado se puede alojar y jugar como invitado. La lista de administración
   evita que el primer visitante se convierta en administrador.
5. Valida, construye para la arquitectura de la VM y arranca desde la raíz.

```sh
docker compose --env-file .env -f docker/compose.oracle.yml config -q
docker compose --env-file .env -f docker/compose.oracle.yml up -d --build
docker compose --env-file .env -f docker/compose.oracle.yml ps
curl -fsS http://127.0.0.1:3000/api/health
curl -fsS https://juegos.example.org/api/games
```

Sustituye el dominio del último comando. Espera a que la aplicación esté sana y a que
Caddy obtenga el certificado. Comprueba el juego con dos dispositivos y verifica que
el QR apunte al dominio correcto. SQLite y los certificados usan volúmenes persistentes.
Evita eliminar los volúmenes al actualizar.

Los navegadores usan el servicio público `wss://relay.clasp.to` para las partidas.
Para otro servidor CLASP compatible, define `CLASP_RELAY_URL` y recrea el contenedor.
Esta configuración mínima deja fuera el almacenamiento S3 para imágenes, datos grandes
y respaldos automáticos. Consulta [el despliegue original](deploy.md) antes de habilitarlos.
El dominio, el correo y otros servicios externos pueden tener costos propios.
