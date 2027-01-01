# Instrucciones para agentes de código

Este archivo es la fuente común de instrucciones para Codex, OpenCode y otros
agentes compatibles con `AGENTS.md`.

## Proyecto

Sitio estático de portfolio y currículum personal. El frontend usa HTML, CSS y
JavaScript sin framework ni proceso de compilación. Nginx sirve el contenido de
`frontend/` y Docker Compose publica el servicio en el puerto `8080`,
accesible solo desde el propio equipo (`127.0.0.1`).

```text
frontend/
  index.html                 Estructura de la página principal
  privacy.html               Política de privacidad
  data/data.json             Contenido del currículum (inglés y español)
  assets/css/                Estilos, agrupados por sección
  assets/js/render.js        Genera el contenido a partir de data.json
  assets/js/site.js          Idioma, menú, carrusel de proyectos y stack
  assets/js/scenes.js        Escenas 3D
  assets/js/vendor/          Three.js r180 (no editar)
  assets/fonts/              Tipografías Newsreader y Montserrat
  assets/images/             Imágenes e iconos
docker-compose.yml           Servicio Nginx
nginx.conf                   Configuración del sitio en Nginx, y de Savia en /savia/
```

## Convenciones de trabajo

- Mantén el sitio estático y sin dependencias de compilación; no introduzcas un
  backend o framework salvo que la tarea lo requiera expresamente.
- Para cambiar datos del currículum, edita `frontend/data/data.json`. Cada texto
  es una cadena, si es igual en los dos idiomas, o `{ "en": …, "es": … }`.
- En `data.json`, `stack[].items[].usedIn` lista los `id` de los proyectos y
  empleos que usan esa tecnología, y `tags` define el color (`sand`, `mint`,
  `coral`) y la traducción de las etiquetas de los proyectos.
- Los títulos de sección, el menú, los botones y los enlaces de contacto están en
  `frontend/index.html`, con el español en el atributo `data-es`.
- Al cambiar los datos, el CSS o el JavaScript, el navegador puede tardar hasta
  una hora en mostrar la versión nueva por la caché. Si cambia la estructura del
  JSON, sube el `?v=` de `data.json` y `render.js` en todos los archivos que los
  cargan (`index.html`, `render.js`, `site.js` y `scenes.js`).
- Las fuentes, las imágenes y `vendor/` se guardan 30 días en caché: si cambias uno
  de esos archivos, cámbiale el nombre o añade `?v=` donde se carga.
- La política de seguridad (CSP) de `nginx.conf` solo permite recursos del propio
  sitio y bloquea los atributos `style` y los scripts en línea. Pon los estilos en
  `assets/css/`; si añades un recurso externo, autorízalo en la CSP.
- `frontend/.well-known/security.txt` caduca: renueva su `Expires` antes del
  1 de diciembre de 2027.
- Las fuentes solo incluyen los pesos usados: Newsreader 400-500 y Montserrat 400-700.
- La portada 3D de un proyecto es la escena de `frontend/assets/js/scenes.js` que
  se llama como su `id`. Un proyecto nuevo necesita su escena, o un bloque
  `architecture` como el de Savia.
- Los estilos se importan desde `frontend/assets/css/all.css`; conserva la
  organización por sección existente.
- El inglés es el idioma base de `frontend/index.html`; `frontend/privacy.html`
  está solo en inglés. La documentación para colaboradores puede
  escribirse en español.
- `/savia/` es otra aplicación (repositorio `Savia-app`), ya compilada en
  `/home/webdev/deploy/savia-web`. Tiene su propia CSP en `nginx.conf`.
- Un proyecto de `data.json` puede llevar un enlace (`link`) o varios (`links`).
- No añadas secretos, credenciales ni datos personales nuevos.
- Evita cambios ajenos al objetivo solicitado y respeta modificaciones que ya
  existan en el árbol de trabajo.

## Ejecución local

Requiere Docker con Compose:

```sh
docker compose up -d
```

Abre `http://localhost:8080`. Para detener el servicio:

```sh
docker compose down
```

No hay scripts de build o test configurados en este repositorio. Al modificar
el frontend, comprueba el cambio en el navegador; para cambios solo de
documentación, revisa las instrucciones y los enlaces afectados.

## Contacto

La página ofrece enlaces a correo electrónico, LinkedIn y GitHub. No hay
formulario de contacto ni integración con una API externa.
