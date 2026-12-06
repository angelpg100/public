// Agente 3 · Publicador del Área VIP.
// Sube a GHL la versión del contenido de una edición SOLO si el revisor la ha aprobado, comprueba que GHL
// la sirve idéntica y legible desde la página (CORS), y la apunta en publicaciones.json.
// Después, el agente crea en Drive el puntero que imprime (carpeta «AREA VIP · Punteros de contenido»)
// (eso es lo que «activa» la versión) y comprueba con --verificar que el backend ya la sirve.
//
// Uso:
//   node tools/publicar.mjs fp34.json --canal prueba|publicada        (exige revisiones/fp34-v<N>.md con «APROBADO»)
//   node tools/publicar.mjs fp34.json --verificar --canal publicada   (pregunta al backend qué versión sirve)
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const [,, file, ...a] = process.argv;
const get = k => { const i = a.indexOf(k); return i > -1 ? a[i + 1] : null; };
const CANAL = get('--canal') || 'prueba';
if (!['prueba', 'publicada'].includes(CANAL)) throw new Error('--canal tiene que ser prueba o publicada');
const API = 'https://script.google.com/macros/s/AKfycbzejeEWe38mKw7A0VbCzTCOiH56CCdF7n7rN4TLHlA1RBvgBwK521dyiPruztjyyRzI/exec';
const REG = new URL('../publicaciones.json', import.meta.url);
const reg = fs.existsSync(REG) ? JSON.parse(fs.readFileSync(REG, 'utf8')) : [];
const raw = fs.readFileSync(file, 'utf8'); const C = JSON.parse(raw);
const curl = args => execFileSync('curl', ['-sS', '--max-time', '120', ...args], { encoding: 'utf8' });

if (a.includes('--verificar')) {
  const r = JSON.parse(curl(['-L', `${API}?accion=contenido&edicion=${C.edicion}&canal=${CANAL}`]));
  const ult = reg.filter(x => x.edicion === C.edicion && x.canal === CANAL).pop();
  if (!r.ok) { console.log(`✗ El backend no sirve contenido para ${C.edicion}/${CANAL}: ${r.error || 'sin respuesta'} (¿está pegado contenido.gs?)`); process.exit(1); }
  console.log(`${r.url === (ult && ult.url) ? '✓' : '✗'} El backend sirve ${C.edicion}/${CANAL} v${r.version}: ${r.url}` + (ult ? `\n  última registrada aquí: v${ult.version} ${ult.url}` : ''));
  process.exit(r.url === (ult && ult.url) ? 0 : 1);
}

// 1) estructura mínima (la misma que comprueba la página antes de aceptar un archivo)
if (!(C.formato === 1 && /^fp\d{2,3}$/.test(C.edicion) && C.dias && C.dias[1] && C.kit && C.miniaturas)) throw new Error('El archivo no tiene la estructura que acepta la página');
const v = +C.version;
const prev = reg.filter(x => x.edicion === C.edicion && x.canal === CANAL).pop();
if (prev && v <= prev.version && !a.includes('--volver-atras')) throw new Error(`La versión ${v} no es nueva: en ${CANAL} ya está la v${prev.version}. Sube la versión con tools/kit.mjs`);

// 2) el revisor tiene que haberla aprobado
const rev = new URL(`../revisiones/${C.edicion}-v${v}.md`, import.meta.url);
if (!fs.existsSync(rev)) throw new Error(`Falta la revisión: revisiones/${C.edicion}-v${v}.md (node tools/revisor.mjs ${file} --salida revisiones/${C.edicion}-v${v}.md)`);
const txt = fs.readFileSync(rev, 'utf8');
if (!/\*\*Resultado: APROBADO\*\*/.test(txt)) throw new Error(`La revisión de ${C.edicion} v${v} está BLOQUEADA: no se publica`);

// 3) subir a GHL
const nombre = `areavip-${C.edicion}-v${v}.json`;
const tmp = `/tmp/${nombre}`; fs.writeFileSync(tmp, raw);
const up = JSON.parse(curl(['-H', 'Version: 2021-07-28', '-H', 'Authorization: Bearer proxy-injected', '-F', `file=@${tmp};type=application/json`, '--form-string', `name=${nombre}`, 'https://services.leadconnectorhq.com/medias/upload-file']));
if (!up.url) throw new Error('GHL no devolvió la dirección del archivo: ' + JSON.stringify(up));

// 4) comprobar que se sirve idéntico y que la página lo puede leer
const head = curl(['-sSI', '-H', 'Origin: https://empieza.metapro.academy', up.url]).toLowerCase();
const bajado = curl([up.url]);
if (bajado !== raw) throw new Error('GHL sirve un archivo distinto al subido: ' + up.url);
if (!/access-control-allow-origin: \*/.test(head)) throw new Error('GHL no permite leer el archivo desde la página (CORS): ' + up.url);
fs.rmSync(tmp);

const fila = { fecha: new Date().toISOString(), edicion: C.edicion, canal: CANAL, version: v, url: up.url, nota: C.nota || '', autor: 'Claude · publicador' };
reg.push(fila); fs.writeFileSync(REG, JSON.stringify(reg, null, 1) + '\n');
console.log(`✓ ${C.edicion} v${v} subida y comprobada (${CANAL}): ${up.url}`);
console.log(`Puntero para Drive (carpeta «AREA VIP · Punteros de contenido»):\n  título: AREA VIP · puntero · ${C.edicion} · ${CANAL} · v${v}\n  contenido: ` + JSON.stringify({ edicion: C.edicion, canal: CANAL, version: v, url: up.url, fecha: fila.fecha, nota: fila.nota, autor: fila.autor }));
