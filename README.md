# Largo

Largo es un cuaderno de guitarra digital, mobile-first y offline. Su flujo principal permite elegir una cuerda, tocar un traste y registrar una idea musical en pocos segundos, sin escribir tablatura ASCII.

## Qué incluye esta iteración

- Inicio con búsqueda y anotaciones recientes.
- Clases con anotaciones asociadas y exportación completa.
- Editor táctil para guitarra de seis cuerdas, trastes 0–24 y trastes recientes.
- Hammer-on, pull-off, slides, bend, release, vibrato, palm mute, mute y let ring.
- Undo/redo del editor.
- Acordes estructurados, BPM, feel, notas y tags.
- Estados de práctica, contador de repeticiones y metrónomo con Web Audio.
- Persistencia local en IndexedDB detrás de un repositorio.
- Exportación imprimible A4 desde el modelo, preparada para “Guardar como PDF”.
- Backup JSON de clases y anotaciones.
- Manifest, service worker y shell offline instalable como PWA.

## Arquitectura

`app/domain.ts` contiene el modelo y la serialización visual de tablaturas. `app/storage.ts` encapsula IndexedDB. `app/LargoApp.tsx` reúne los flujos de UI del MVP en una navegación sin rutas frágiles, adecuada para hosting estático. La marca vive en `APP_NAME` y en los metadatos/manifest, de modo que puede reemplazarse sin tocar el dominio.

El documento almacena afinación, cuerdas, notas, posición, técnica y objetivo como datos. ASCII y PDF se derivan de ese modelo. La forma deja espacio para compases, duraciones, otras afinaciones e instrumentos sin implementarlos todavía.

## Desarrollo

Requiere Node.js 22.13 o posterior.

```bash
npm ci
npm run dev
```

La aplicación queda disponible normalmente en `http://localhost:3000`.

## Calidad y build

```bash
npm test
npm run build
```

Los tests cubren técnicas, afinación y generación ASCII desde el modelo. El build genera la aplicación para el runtime de Sites/Cloudflare.

## Datos y privacidad

Las clases y anotaciones se guardan sólo en IndexedDB del dispositivo. No existen cuenta, backend ni sincronización. Ajustes permite descargar un backup JSON. La tabla `audio` ya queda reservada en IndexedDB para blobs, pero la grabación todavía no se expone en esta iteración.

## PDF

“Exportar PDF” crea un documento A4 independiente a partir del modelo y abre el diálogo nativo de impresión; en Android, Chrome y escritorio se elige “Guardar como PDF”. No captura la pantalla. La clase completa utiliza el mismo generador y evita cortar cada ejercicio entre páginas.

## PWA y offline

`public/manifest.webmanifest` define instalación standalone, colores e icono. `public/sw.js` precachea el shell y actualiza los recursos visitados con una estrategia network-first y fallback offline. IndexedDB conserva el contenido sin conexión.

## GitHub Pages

Largo mantiene dos builds: `npm run build` para Sites y `npm run build:pages` para una salida estática con base `/Largo/`. La Action `.github/workflows/pages.yml` valida, construye y publica automáticamente cada push a `main`.

En GitHub, ir a **Settings → Pages** y seleccionar **Source: GitHub Actions**. No usar “Deploy from a branch”: el branch contiene el código fuente, mientras que la Action publica el artefacto estático correcto.

## Android futuro

No se agregó Capacitor al MVP. Cuando la PWA esté estabilizada, se puede incorporar sin una segunda codebase:

```bash
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init Largo com.example.largo
npx cap add android
```

Luego se configura `webDir` con el directorio del build estático y se ejecuta `npx cap sync android`. El repositorio, dominio y UI actuales no dependen del navegador fuera de adaptadores concretos como IndexedDB y Web Audio.

## Limitaciones y próximos pasos

- Incorporar grabación MediaRecorder y reproducción persistida en el store `audio`.
- Convertir la impresión A4 en archivos PDF compartibles mediante Web Share API.
- Importar backups y, si incluyen audio, migrar a un contenedor ZIP.
- Agregar edición explícita del objetivo de bend/técnica y movimiento/duplicación de notas.
- Afinar el service worker con versionado de assets generado por build.
- Completar pipeline de GitHub Pages cuando se elija ese hosting como definitivo.
