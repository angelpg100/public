// Agente 1 · Productor — cápsulas de vídeo del Área VIP.
// Corta una grabación en cápsulas MP4 independientes y limpias (h264/aac, sin pistas de datos,
// sin capítulos ni metadatos de Zoom, con «faststart» para que empiecen a verse al momento en el móvil),
// comprueba cada una con ffprobe y, con --subir, las sube a la biblioteca de medios de GHL.
//
// Uso: node tools/cortar.mjs <grabacion.mp4> <cortes.json> <carpeta_salida> [--subir] [--prefijo fp34-d1-clase]
//   cortes.json: [{"kind":"Xavi Molleví · Práctica","t":"Título de la cápsula","s":"1:02:15","e":"1:05:40"}, ...]
//   (s y e en h:mm:ss, mm:ss o segundos)
// Escribe <carpeta_salida>/videos.json con las entradas listas para el kit: {kind,t,d,mp4}.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const [,, src, cortesF, outDir, ...rest] = process.argv;
const SUBIR = rest.includes('--subir');
const pi = rest.indexOf('--prefijo'); const PREF = pi > -1 ? rest[pi + 1] : 'capsula';
const seg = v => typeof v === 'number' ? v : String(v).split(':').map(Number).reduce((a, b) => a * 60 + b, 0);
const ficha = s => { const m = Math.round(s / 30) / 2; return m < 1 ? `${Math.max(1, Math.round(s))} s` : `${String(m).replace('.', ',')} min`; };
const slug = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
const probe = f => JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_format', '-show_streams', '-show_chapters', '-of', 'json', f], { encoding: 'utf8' }));

const cortes = JSON.parse(fs.readFileSync(cortesF, 'utf8'));
fs.mkdirSync(outDir, { recursive: true });
const res = []; let fallos = 0;
cortes.forEach((c, i) => {
  const s = seg(c.s), e = seg(c.e), dur = e - s;
  if (!(dur > 5)) { console.log(`✗ ${i + 1} «${c.t}»: el corte dura ${dur}s`); fallos++; return; }
  const f = path.join(outDir, `${PREF}-${String(i + 1).padStart(2, '0')}-${slug(c.t)}.mp4`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(s), '-i', src, '-t', String(dur),
    '-map', '0:v:0', '-map', '0:a:0?', '-map_chapters', '-1', '-map_metadata', '-1', '-dn', '-sn',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-pix_fmt', 'yuv420p', '-profile:v', 'high',
    '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', f]);
  const p = probe(f), real = +p.format.duration;
  const tipos = p.streams.map(x => x.codec_type), problemas = [];
  if (tipos.some(t => t !== 'video' && t !== 'audio')) problemas.push('pistas extra');
  if ((p.chapters || []).length) problemas.push('capítulos');
  if (Math.abs(real - dur) > 2) problemas.push(`dura ${real.toFixed(1)}s y debía durar ${dur}s`);
  const mb = fs.statSync(f).size / 1048576;
  if (mb > 480) problemas.push(`pesa ${mb.toFixed(0)} MB (GHL admite 500 MB)`);
  if (problemas.length) { console.log(`✗ ${i + 1} «${c.t}»: ${problemas.join(' · ')}`); fallos++; return; }
  const item = { kind: c.kind, t: c.t, d: ficha(real), mp4: null, _archivo: path.basename(f), _seg: +real.toFixed(1) };
  if (SUBIR) {
    const out = execFileSync('curl', ['-sS', '--max-time', '600', '-H', 'Version: 2021-07-28', '-H', 'Authorization: Bearer proxy-injected',
      '-F', `file=@${f};type=video/mp4`, '--form-string', `name=${path.basename(f)}`, 'https://services.leadconnectorhq.com/medias/upload-file'], { encoding: 'utf8' });
    const r = JSON.parse(out); if (!r.url) { console.log(`✗ ${i + 1} «${c.t}»: no se pudo subir (${out.slice(0, 120)})`); fallos++; return; }
    item.mp4 = r.url;
  }
  res.push(item);
  console.log(`✓ ${i + 1} «${c.t}» · ${item.d} (${real.toFixed(1)} s) · ${mb.toFixed(1)} MB${item.mp4 ? ' · subido' : ''}`);
});
fs.writeFileSync(path.join(outDir, 'videos.json'), JSON.stringify(res, null, 1) + '\n');
console.log(`${res.length} cápsulas listas, ${fallos} con problemas → ${path.join(outDir, 'videos.json')}`);
process.exit(fallos ? 1 : 0);
