// Agente 1 · Productor — mete en el archivo de la edición (fpXX.json) el contenido de un día y sube la versión.
// No publica nada: deja la PROPUESTA en el archivo; el revisor la comprueba y el publicador la sube.
//
// Uso:
//   node tools/kit.mjs fp34.json --dia 1 --seccion clase --kit kit-d1-clase.json [--videos salida/videos.json]
//   node tools/kit.mjs fp34.json --dia 1 --campo yt=https://youtube.com/live/XXXX --campo live=https://streamyard.com/watch/YYYY
//   node tools/kit.mjs fp34.json --mostrar-final true
// kit-dX-seccion.json: {audio, dur, min, ideas:[], nota:[], quiz:[{q,o,c,why,v}], descargas:[{t,u}], enlaces:[{t,u}], checklist:[], ordPractico:[]}
// Campos de día permitidos: live (StreamYard), zoom, vipAt, yt (grabación clase), vipRec (grabación VIP), opinion, title, vip.
import fs from 'node:fs';
const [,, file, ...a] = process.argv;
const get = k => { const i = a.indexOf(k); return i > -1 ? a[i + 1] : null; };
const all = k => a.flatMap((x, i) => x === k ? [a[i + 1]] : []);
const C = JSON.parse(fs.readFileSync(file, 'utf8'));
const cambios = [];
const dia = get('--dia') ? +get('--dia') : null;
if (dia && !C.dias[dia]) throw new Error('El día ' + dia + ' no existe en ' + file);

const CAMPOS = ['live', 'zoom', 'vipAt', 'yt', 'vipRec', 'opinion', 'title', 'vip'];
for (const kv of all('--campo')) {
  const i = kv.indexOf('='); const k = kv.slice(0, i), v = kv.slice(i + 1);
  if (!CAMPOS.includes(k)) throw new Error('Campo no permitido: ' + k);
  if ((k === 'live' && !C.dias[dia].final) && !/^https:\/\/streamyard\.com\//.test(v)) throw new Error('El directo tiene que ser un enlace de StreamYard: ' + v);
  if ((k === 'zoom') && !/^https:\/\/us06web\.zoom\.us\//.test(v)) throw new Error('El enlace de la VIP tiene que ser de Zoom: ' + v);
  if ((k === 'yt' || k === 'vipRec') && !/(?:youtube\.com\/(?:live\/|watch\?v=)|youtu\.be\/)[A-Za-z0-9_-]{11}/.test(v)) throw new Error('La grabación tiene que ser de YouTube: ' + v);
  C.dias[dia][k] = v; cambios.push(`día ${dia}: ${k} = ${v}`);
}

const sec = get('--seccion');
if (sec) {
  if (!['clase', 'vip'].includes(sec)) throw new Error('--seccion tiene que ser clase o vip');
  const K = JSON.parse(fs.readFileSync(get('--kit'), 'utf8'));
  if (get('--videos')) K.videos = JSON.parse(fs.readFileSync(get('--videos'), 'utf8')).map(({ kind, t, d, mp4 }) => ({ kind, t, d, mp4 }));
  const faltan = ['audio', 'dur', 'ideas', 'nota', 'quiz', 'checklist', 'videos'].filter(k => !K[k] || (Array.isArray(K[k]) && !K[k].length));
  if (faltan.length) console.log('⚠ el kit no trae: ' + faltan.join(', ') + ' (la norma pide checklist siempre)');
  if ((K.videos || []).some(v => !v.mp4)) throw new Error('Hay cápsulas sin MP4 subido (usa cortar.mjs --subir)');
  if (/no trading\s*·\s*no pelotazos/i.test(JSON.stringify(K))) throw new Error('Frase prohibida «No trading · No pelotazos»');
  (K.quiz || []).forEach((q, i) => { if (q.o[q.c] === undefined) throw new Error(`Test, pregunta ${i + 1}: la respuesta correcta no existe`); if (q.v !== undefined && !K.videos[q.v]) throw new Error(`Test, pregunta ${i + 1}: el vídeo de repaso ${q.v} no existe`); });
  C.kit[dia] = C.kit[dia] || {}; C.kit[dia][sec] = K;
  cambios.push(`día ${dia}: kit ${sec} con ${K.videos.length} cápsulas, ${(K.ideas || []).length} ideas, ${(K.quiz || []).length} preguntas`);
}
if (get('--mostrar-final') !== null) { C.mostrarDia6 = get('--mostrar-final') === 'true'; cambios.push('sesión final visible: ' + C.mostrarDia6); }

if (!cambios.length) { console.log('Nada que cambiar.'); process.exit(0); }
C.version = (+C.version || 0) + 1; C.publicado = new Date().toISOString();
C.nota = cambios.join(' · ');
fs.writeFileSync(file, JSON.stringify(C, null, 1) + '\n');
console.log(`${file} → versión ${C.version}\n  ` + cambios.join('\n  '));
