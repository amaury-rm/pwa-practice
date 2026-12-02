# GeoPWA UTXJ

Mini aplicación web progresiva de geolocalización para la práctica guiada **Semana 13 — Acceso al Dispositivo en PWA**. Permite consultar la posición, verla en un mapa de OpenStreetMap, seguir el movimiento, elegir un destino y solicitar una vibración al llegar. No usa servidor de aplicación ni base de datos.

## Objetivos y tecnologías

- Consultar la Geolocation API con permiso del usuario y manejar errores de ubicación.
- Mostrar posición, precisión y destino en un mapa interactivo de Leaflet y OpenStreetMap.
- Instalar la aplicación mediante manifest y cargar su interfaz sin conexión mediante Service Worker y Cache API.
- Practicar `watchPosition()`, `clearWatch()` y Vibration API en el reto de ampliación.

Se usan HTML5, CSS3 y JavaScript Vanilla. Leaflet 1.9.4 se distribuye localmente bajo su [licencia MIT](vendor/leaflet/LICENSE); los mosaicos de OpenStreetMap se solicitan en línea y conservan su atribución en el mapa.

## Estructura

```text
.
├── index.html              Interfaz accesible
├── styles.css              Diseño adaptable
├── app.js                  Ubicación, mapa, seguimiento y destino
├── sw.js                   Caché versionada y respuesta sin conexión
├── manifest.json           Configuración de instalación
├── icon-192.png            Icono PNG 192 × 192
├── icon-512.png            Icono PNG 512 × 512
├── vendor/leaflet/         Leaflet, imágenes de marcador y licencia
├── Dockerfile              Imagen NGINX para DigitalOcean
├── .dockerignore           Contexto de construcción reducido
├── .do/app.yaml             Especificación de DigitalOcean App Platform
├── .gitignore
└── README.md
```

El directorio mostrado es la raíz del repositorio existente. `manifest.json` y `sw.js` están en esa raíz. Las rutas son relativas, de modo que la aplicación puede vivir en `/` o bajo una ruta de proyecto como `/pwa-practice/`.

## Requisitos y ejecución

Usa un navegador moderno con geolocalización habilitada y abre la aplicación mediante **localhost** o **HTTPS**. Debes permitir el acceso a la ubicación para consultar las coordenadas. Se necesita conexión en la primera visita para instalar el cascarón; posteriormente la interfaz y Leaflet cargan desde caché. Los mosaicos de áreas no visitadas requieren conexión.

Desde la raíz del repositorio:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Abre `http://127.0.0.1:8000/`. También puedes usar Live Server en VS Code. Abrir `index.html` directamente como archivo no permite registrar el Service Worker.

### Contenedor Docker y DigitalOcean

El `Dockerfile` usa NGINX sin privilegios para servir únicamente los archivos estáticos en el puerto **8080**. No agrega backend ni base de datos. Para construir y probar localmente:

```bash
docker build --platform linux/amd64 -t geopwa-utxj:local .
docker run --rm -p 8080:8080 geopwa-utxj:local
```

Abre `http://127.0.0.1:8080/` en la computadora. Para usar la geolocalización desde un móvil, despliega el contenedor en una URL HTTPS: una dirección HTTP de la red local no es un contexto seguro para la Geolocation API.

Para subirla a **DigitalOcean Container Registry** después de configurar `doctl` y crear un registro:

```bash
doctl registries login MI_REGISTRO
docker tag geopwa-utxj:local registry.digitalocean.com/MI_REGISTRO/geopwa-utxj:1.0.0
docker push registry.digitalocean.com/MI_REGISTRO/geopwa-utxj:1.0.0
```

En **DigitalOcean App Platform**, elige **Create → App Platform → Container image**, selecciona esa imagen y etiqueta, configura un servicio web con puerto HTTP **8080** y ruta `/`, y despliega. App Platform proporciona una URL HTTPS. No se necesitan variables de entorno. La imagen debe estar en un registro accesible por DigitalOcean; construirla localmente no la publica.

También puedes crear la aplicación con la especificación [`.do/app.yaml`](.do/app.yaml), después de subir la imagen indicada. Ajusta `region` si deseas otra región; el YAML usa el registro predeterminado de tu cuenta de DigitalOcean, el repositorio `geopwa-utxj` y la etiqueta `1.0.0`. El servicio se expone en la ruta `/` por defecto.

```bash
doctl apps create --spec .do/app.yaml
```

La configuración de la imagen y las rutas `COPY` se revisaron estáticamente. La construcción y la ejecución del contenedor quedan pendientes en un equipo con acceso al daemon de Docker.

## Uso

1. Pulsa **Obtener ubicación** y acepta el permiso. Se muestran latitud, longitud y precisión; el mapa se centra con zoom 16 y actualiza el mismo marcador y círculo.
2. Pulsa **Iniciar seguimiento** para actualizar la posición continuamente. Pulsa **Detener seguimiento** para llamar a `clearWatch()`; solo puede haber un observador activo.
3. Toca el mapa para elegir un destino. La distancia restante se calcula en metros con `map.distance()`; puedes cambiarlo tocando otra zona o eliminarlo.
4. Ajusta el radio de llegada entre 10 y 1000 m (50 m por defecto). Al entrar en el radio aparece un aviso y se habilita **Vibrar al llegar** si el navegador admite `navigator.vibrate`. La vibración solo se solicita al pulsar el botón. Si no hay soporte, la llegada sigue mostrándose visualmente.

Los mensajes de error cubren permiso denegado (`1`), posición no disponible (`2`) y tiempo agotado (`3`). Una solicitud puntual fallida puede repetirse. Un error temporal durante el seguimiento mantiene el observador; el permiso denegado lo detiene.

## GitFlow

El repositorio ya tenía un commit inicial, `main`, una rama `dev` y un remoto `origin`. Se conservaron. El desarrollo creó `develop` desde `main` y siguió este flujo real: `develop` → `feature/*` → commit convencional → `develop` mediante `merge --no-ff` → `release/1.0.0` → `main` y `develop`. Las ramas de funcionalidad y lanzamiento se conservan para revisión. No se crea una rama `hotfix/*` sin una incidencia posterior al lanzamiento.

| Rama | Responsabilidad |
| --- | --- |
| `main` | Versión estable etiquetada |
| `develop` | Integración de funcionalidades |
| `feature/project-setup` | Estructura e iconos |
| `feature/user-interface` | Interfaz adaptable |
| `feature/geolocation-map` | Geolocalización y Leaflet |
| `feature/permissions-errors` | Contexto seguro, permisos y errores |
| `feature/pwa-offline` | Manifest, Service Worker y recursos locales |
| `feature/tracking-vibration` | Seguimiento, destino y vibración |
| `feature/docker-deployment` | Imagen Docker para DigitalOcean |
| `feature/digitalocean-app-spec` | YAML de App Platform |
| `release/1.0.0` | Validación, correcciones y documentación |

## Pruebas con Chrome DevTools

Abre DevTools con **F12**. Para simular posiciones, usa **Más herramientas → Sensors → Location** e introduce latitud y longitud. En **Application → Manifest** revisa nombre, iconos e instalación; en **Application → Service Workers** comprueba que `sw.js` esté activado. Para probar sin conexión, carga una vez en línea, activa **Network → Offline** y recarga. Usa la barra de dispositivos (**Ctrl+Mayús+M**) para revisar el diseño móvil.

| Escenario | Acción y resultado esperado |
| --- | --- |
| Ubicación | Simula Xicotepec (`20.2767`, `-97.9617`), pulsa Obtener ubicación y comprueba coordenadas, zoom 16, marcador y círculo. |
| Permiso rechazado | Bloquea la ubicación del sitio; debe aparecer un mensaje de permiso y quedar disponible el reintento. |
| Posición no disponible | En Sensors elige una ubicación no disponible; debe mostrarse un mensaje específico. |
| Tiempo agotado | Simula una respuesta lenta o comprueba el manejador de error `3`; debe mostrarse un mensaje específico. |
| Marcador y coordenadas | Cambia a Puebla (`19.0414`, `-98.2063`) o Ciudad de México (`19.4326`, `-99.1332`) y solicita de nuevo; el marcador y círculo existentes deben moverse. |
| Seguimiento | Inícialo, cambia la posición en Sensors y comprueba actualización; deténlo y comprueba que los botones cambien de estado. |
| Destino y distancia | Toca el mapa, comprueba distancia en metros, cambia el destino y luego elimínalo. |
| Llegada y vibración | Marca un destino cercano o amplía el radio; comprueba el aviso y pulsa Vibrar al llegar en un dispositivo compatible. En uno incompatible comprueba el aviso visual. |
| PWA y offline | Revisa manifest, Service Worker, caché e instalación; recarga sin conexión y comprueba que la interfaz y Leaflet sigan visibles, con aviso sobre mosaicos externos. |
| Móvil | Comprueba anchos de 375 px y otros tamaños sin desplazamiento horizontal. |

### Validación realizada

- `node --check app.js` y `node --check sw.js`: sintaxis correcta.
- `manifest.json`: JSON válido sin errores en Chromium; iconos PNG de 192 × 192 y 512 × 512; 19 referencias locales verificadas.
- Chromium headless con geolocalización simulada: ubicación, zoom 16, precisión, destino a 111 m, llegada al ampliar el radio, un solo marcador después de cambiar coordenadas durante `watchPosition()`, detención con `clearWatch()`, los tres mensajes de error, activación del Service Worker y caché `geopwa-v1`.
- Chromium headless: al pulsar Vibrar al llegar se mostró el resultado de la API; al simular ausencia de soporte se deshabilitó el botón y se mostró el aviso visual.
- Chromium en modo sin conexión: la página y Leaflet cargaron desde caché y se mostró el aviso correspondiente. A 375 px no hubo desbordamiento horizontal y el mapa midió 320 px de alto.

Quedan por comprobar **en un dispositivo físico** la señal GPS real, la vibración háptica y el flujo visual de instalación. La simulación de los errores `2` y `3` usó respuestas controladas de la API; no equivale a reproducir una falla real de hardware o red.

## ¿Qué tanto puede acceder una PWA al hardware frente a una aplicación nativa?

Una PWA puede acceder a varias capacidades del dispositivo **a través de APIs del navegador**, con permisos y en contextos seguros. El alcance exacto depende del navegador y del sistema operativo. Una aplicación nativa suele tener más APIs del sistema, mayor integración en segundo plano y acceso a sensores o dispositivos que la web no expone o expone solo parcialmente.

| Capacidad | PWA | Aplicación nativa |
| --- | --- | --- |
| Cámara y micrófono | `MediaDevices.getUserMedia()` solicita permiso y entrega audio o video en navegadores compatibles. | APIs del sistema con controles más amplios sobre captura y dispositivos. |
| Ubicación | `getCurrentPosition()` y `watchPosition()` requieren permiso y contexto seguro; pueden variar en precisión y disponibilidad. | APIs del sistema con opciones adicionales, especialmente para trabajo en segundo plano. |
| Vibración | `navigator.vibrate()` ofrece patrones sencillos si el navegador y el dispositivo lo permiten. | Control háptico más amplio mediante APIs del sistema. |
| Datos locales | IndexedDB almacena datos estructurados; Cache API almacena respuestas para uso offline. | Almacenamiento y bases de datos del sistema con integración más amplia. |
| Archivos | File System Access API puede abrir o guardar archivos con intervención del usuario, cuando existe soporte; también hay selección de archivos mediante HTML. | Acceso integrado al sistema de archivos según permisos del sistema. |
| Seguridad y distribución | Se ejecuta en el aislamiento del navegador, normalmente bajo HTTPS, y puede instalarse desde la web. | Usa permisos del sistema operativo y suele distribuirse por tiendas o instaladores. |

Esta práctica implementa geolocalización, vibración y Cache API. Cámara, micrófono, IndexedDB y File System Access se analizan de forma teórica; no forman parte del prototipo solicitado.

## Matriz de cumplimiento del PDF

| Página del PDF | Requisito | Archivo responsable | Estado |
| --- | --- | --- | --- |
| 2–6 | APIs del dispositivo y comparación PWA/nativa | `README.md` | Documentado |
| 8–10 | Mini PWA con Geolocation API, Leaflet, manifest, SW y estructura | `index.html`, `app.js`, `manifest.json`, `sw.js`, `vendor/leaflet/` | Implementado |
| 9 | Localhost/HTTPS y permiso de ubicación | `app.js`, `README.md` | Implementado y documentado |
| 11 | Manifest con nombre, inicio, tema e icono | `manifest.json`, `icon-192.png`, `icon-512.png` | Implementado |
| 12 | Botón, coordenadas, mapa y Leaflet | `index.html`, `styles.css`, `app.js` | Implementado |
| 13–14 | Disponibilidad, `getCurrentPosition()`, coordenadas y marcador | `app.js` | Implementado |
| 15 | Errores `1`, `2`, `3` y precisión | `app.js`, `index.html` | Implementado |
| 16 | Registro y caché del cascarón | `app.js`, `sw.js` | Implementado |
| 17 | Simulación de coordenadas en DevTools | `README.md` | Guía y prueba automatizada |
| 18 | `watchPosition()` y botón de vibración al llegar | `index.html`, `styles.css`, `app.js` | Implementado |
| 19 | Funcionalidad real y código con permisos | `app.js`, `README.md` | Validación parcial; dispositivo físico pendiente |

## Limitaciones conocidas

- Los mosaicos de OpenStreetMap no se precargan ni se descargan masivamente; requieren red para áreas no almacenadas por el navegador.
- La ubicación depende del permiso, la precisión y la disponibilidad del dispositivo. La app no realiza seguimiento en segundo plano.
- Vibration API puede no existir o puede no producir una vibración física en algunos navegadores y equipos; siempre se muestra la llegada en pantalla.
- El cascarón offline requiere una primera carga en línea para instalar el Service Worker. Los archivos se actualizan cuando se publique una nueva versión de la caché.

## Publicación opcional en GitHub Pages

Este trabajo no publica ni modifica el remoto. Cuando decidas publicarlo, sube las ramas y la etiqueta:

```bash
git push origin main develop feature/project-setup feature/user-interface feature/geolocation-map feature/permissions-errors feature/pwa-offline feature/tracking-vibration feature/docker-deployment feature/digitalocean-app-spec release/1.0.0
git push origin v1.0.0
```

En GitHub entra en **Settings → Pages → Build and deployment**, elige **Deploy from a branch**, selecciona `main` y la carpeta `/ (root)`. La URL resultante usará HTTPS y conservará las rutas relativas del proyecto.
