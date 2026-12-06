# Área VIP · Manual de los agentes

Este es el manual que lee cada tarea programada al empezar. El diseño aprobado está en
`AREA_VIP_agentes_diseno.md` (proyecto CONTENIDO LANZAMIENTOS); aquí está cómo se ejecuta.

## Dónde está cada cosa

| Qué | Dónde |
|---|---|
| Página fija del Área VIP (plantilla) | `pagina/area-vip.tpl.html` → se monta con `node tools/construir_pagina_v2.mjs` |
| Contenido de cada edición | `fp33.json`, `fp34.json` (una por lanzamiento) |
| Versiones publicadas | `publicaciones.json` + carpeta de Drive «AREA VIP · Punteros de contenido» |
| Revisiones | `revisiones/<edicion>-v<N>.md` |
| Glosario de transcripción | `glosario.json` |
| Backend (pegar una vez) | `backend/contenido.gs` |
| Publicar la página (una vez) | `PUBLICAR.md` |

Herramientas:

| Agente | Comando | Qué hace |
|---|---|---|
| 1 · Productor | `node tools/aplicar_glosario.mjs bruta.txt limpia.txt` | Corrige la transcripción con el glosario |
| 1 · Productor | `node tools/cortar.mjs grabacion.mp4 cortes.json salida --subir --prefijo fp34-d1-clase` | Cápsulas MP4 limpias, comprobadas y subidas a GHL → `salida/videos.json` |
| 1 · Productor | `node tools/kit.mjs fp34.json --dia 1 --seccion clase --kit kit.json --videos salida/videos.json` | Mete el kit del día y sube la versión (propuesta) |
| 1 · Productor | `node tools/kit.mjs fp34.json --dia 1 --campo live=… --campo yt=…` | Enlaces del día (StreamYard, YouTube, Zoom) |
| 2 · Revisor | `node tools/revisor.mjs fp34.json --dias 1 --transcripciones trans --salida revisiones/fp34-v<N>.md` | Lista fija; sale con error si algo bloquea |
| 2 · Revisor | `node tools/probar_pagina.cjs pagina/area-vip.html` | Página: errores, desbordes, que no falte nada, píxel y trazabilidad |
| 3 · Publicador | `node tools/publicar.mjs fp34.json --canal prueba` y después `--canal publicada` | Sube la versión aprobada, la comprueba e imprime el puntero |
| 3 · Publicador | `node tools/publicar.mjs fp34.json --verificar --canal publicada` | Confirma que el backend sirve la versión nueva |

## Normas de Ángel (no se negocian)

1. El área se edita desde UN solo sitio: este repositorio. Nadie pega código en GHL que no salga de aquí.
2. Nada puede faltar en ningún día. Tras cada cambio: revisor + `probar_pagina.cjs` (las dos ediciones).
3. No inventar datos, fechas, guías ni testimonios. Cada cifra del resumen tiene que estar en la transcripción.
4. Guías: solo las de la página VIP del mes anterior (`_grabaciones-vip.html`). Nunca de otra fuente.
5. Textos firmados «Equipo MetaPro». Nunca «No trading · No pelotazos». Castellano siempre.
6. Al cambiar fechas o enlaces, avisar para actualizar los bots de WhatsApp de GHL («María» y «Vera - Bot VIP»).
7. Tras 15 días desde el Día 1, los VIP mantienen el contenido pero no el soporte; no se muestra la fecha de fin.
8. Directos de YouTube: «Permitir inserción» activado y visibilidad pública o no listada (si no, la grabación no se ve dentro del área).

## Día de directo (hora de España)

| Hora | Quién | Qué |
|---|---|---|
| Antes de las 19:00 | Productor | Enlaces del día en el JSON (StreamYard, Zoom), revisión y publicación |
| Fin del directo + 30 min | Productor | Grabación de la clase (YouTube/StreamYard), transcripción + glosario, cortes, kit de la clase |
| Fin de la VIP + 30 min | Productor | Grabación y transcripción de Zoom, cortes, kit de la VIP |
| 20:40 | Revisor | Lista fija. Si bloquea: devuelve los fallos al productor (máx. 2 vueltas) y, si sigue, avisa a Ángel |
| 21:00 | Publicador | Sube la versión aprobada (prueba → publicada), crea el puntero, verifica |
| 21:05 | Publicador | Aviso a Ángel en una línea: «Día X publicado y revisado» o «Día X bloqueado por …» |
| Mañana siguiente | Productor | Si el equipo subió la VIP a YouTube: `--campo vipRec=…`, revisión y publicación |

Regla fija: la clase y las guías del día, publicadas antes de las 21:00; los kits, lo antes posible.

## Formato de los cortes (`cortes.json`)

```json
[{"kind": "Xavi Molleví · Práctica", "t": "Crea la posición: elige el pool ETH/USDC", "s": "1:02:15", "e": "1:06:10"}]
```
4 a 11 cápsulas de la clase y 5 a 7 de la VIP. Cada una se entiende sola. `kind` = «Profesor · Tema».

## Formato del kit (`kit.json`)

```json
{"audio": "https://files.leadconnectorhq.com/…mp3", "dur": "3:19", "min": 4,
 "ideas": ["<strong>Titular de la idea.</strong> Desarrollo con <span class=\"d\">lo importante</span>."],
 "nota": ["<b>Título del aviso:</b> texto."],
 "quiz": [{"q": "Pregunta", "o": ["A", "B", "C"], "c": 1, "why": "Por qué", "v": 0}],
 "descargas": [{"t": "Guía …", "u": "https://…pdf"}], "enlaces": [{"t": "Uniswap", "u": "https://app.uniswap.org/"}],
 "checklist": ["Paso comprobable"], "ordPractico": [3, 4, 0, 1, 2]}
```
`v` en el test = índice de la cápsula que hay que repasar si se falla. `ordPractico` = orden de cápsulas para los estilos Activo y Pragmático.

## Prompts de las tareas programadas

Cada tarea arranca en una sesión nueva sobre este repositorio (rama de trabajo del Área VIP) y lee este manual.

**Productor (días de directo, 21:25 y 23:35):**
> Lee area-vip/MANUAL.md. Edición: <fpXX>. Día: el de hoy. Prepara el kit de la clase (y de la VIP si ya terminó) siguiendo la sección «Día de directo»: grabación, transcripción con glosario, cortes con cortar.mjs --subir, kit.json, kit.mjs. No publiques: deja la propuesta en el JSON, haz commit y push, y pasa el turno al revisor.

**Revisor (20:40 y tras cada propuesta):**
> Lee area-vip/MANUAL.md. Revisa la última versión de <fpXX>.json con revisor.mjs (con las transcripciones) y probar_pagina.cjs. No has visto cómo se hizo: solo compruebas el resultado. Guarda revisiones/<fpXX>-v<N>.md, commit y push. Si bloquea, devuelve la lista de fallos.

**Publicador (21:00):**
> Lee area-vip/MANUAL.md. Si revisiones/<fpXX>-v<N>.md dice APROBADO: publicar.mjs --canal publicada, crea el puntero en Drive, publicar.mjs --verificar, y avisa a Ángel en una línea. Si no hay revisión aprobada, avisa «Día X bloqueado por …».

**Accesos VIP (cada 30 min; cada 10 de 20:30 a 24:00 en días de directo):**
> Cruza las compras del VIP (Stripe y pestaña «COMPRAN VIP» del sheet del lanzamiento) con las altas del Área VIP. Da de alta a quien falte con accion=alta. Avisa solo si hay algo raro: un pago sin teléfono o un teléfono que no cuadra.
