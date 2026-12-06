# Área VIP · Cómo publicar la página nueva

Página: `area-vip/pagina/area-vip.html` (se genera con `node tools/construir_pagina_v2.mjs`).
Pruebas: `node tools/probar_pagina.cjs pagina/area-vip.html` (las dos ediciones, todos los días, momentos y pantallas, móvil y escritorio; tiene que salir todo a 0).

Código para copiar:
https://raw.githubusercontent.com/angelpg100/public/claude/relaxed-galileo-u07rvb/area-vip/pagina/area-vip.html

## Paso 1 · Página de prueba (no toca la publicada)

1. GHL → subcuenta DEFI HOUSE SL → Sites → Funnels → «03. Finanzas PRO VIP - LZ 2026».
2. Duplica el paso de la página del Área VIP (o crea un paso nuevo) con la ruta `area-vip-prueba`.
3. En ese paso, borra el bloque de código que traiga y añade un bloque «Custom HTML» → Open Code Editor.
4. Abre el enlace de arriba, selecciona todo (Ctrl+A / Cmd+A), copia y pégalo en el editor. Save → Save page → Publish.
5. Prueba en el móvil y en el ordenador:
   - `https://empieza.metapro.academy/area-vip-prueba` con un teléfono VIP real del FP34 y otro del FP33.
   - Vista de equipo: `https://empieza.metapro.academy/area-vip-prueba?revision=mp33equipo`
     (barra de revisión: edición, día, momento, perfil y estilo).

## Paso 2 · Publicar en la página real

Mismo procedimiento de siempre en la página del Área VIP (pageId HJPn2ksLq2JxBO8EmJSX):
Custom Code → Open Code Editor → pegar → Save → Save page → Publish.

Comprobaciones tras publicar:
- El píxel GTM-WVQ85GK7 sale 2 veces en la página (lo pone el funnel; el bloque no lleva píxel).
- La imagen para compartir (og:image) sigue.
- El bloque lleva «Trazabilidad de visionado (v1».

Desde este momento, el Área VIP se edita SOLO desde este repositorio.

## Paso 3 · Publicar días sin tocar la página (una sola vez)

1. Apps Script «AREA VIP · Accesos (backend)»: pega al final el contenido de `backend/contenido.gs`.
2. Al principio de `doGet(e)` añade esta línea:
   `if (e && e.parameter && e.parameter.accion === 'contenido') return contenidoVip_(e);`
3. Implementar → Gestionar implementaciones → editar la actual → Versión: «Nueva versión» → Implementar.
   (Así la URL del backend no cambia.) Si pide permisos para Drive, acéptalos: lee la carpeta de punteros.
4. Comprobación: `node tools/publicar.mjs fp34.json --verificar --canal prueba` tiene que responder ✓.

Cómo se activa una versión (lo hace el publicador): crea en la carpeta de Drive
«AREA VIP · Punteros de contenido» (https://drive.google.com/drive/folders/1bgkKSICo4zRUYpWz8q_l2yybYATx_XGG)
un archivo «AREA VIP · puntero · <edicion> · <canal> · v<N>» con la línea JSON que imprime `tools/publicar.mjs`.
El backend sirve el más reciente de cada edición y canal. Volver atrás = crear un puntero nuevo con la url anterior.

Hasta que esté el paso 3, la página usa la copia del contenido que lleva dentro.
