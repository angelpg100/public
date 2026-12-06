// Agente 2 · Revisor del Área VIP — lista fija (AREA_VIP_agentes_diseno.md, punto 4).
// Revisa el contenido de una edición (fpXX.json) SIN haber visto cómo se hizo: solo el resultado.
// Uso: node tools/revisor.mjs fp33.json [--dias 1,2] [--transcripciones carpeta] [--salida revisiones/x.md]
//   --transcripciones: carpeta con <dia>-clase.txt / <dia>-vip.txt para comprobar que cada cifra del
//   resumen aparece en la transcripción (regla 8). Sin ella, esa regla queda «pendiente».
// Sale con código 1 si algo BLOQUEA la publicación.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2);
const file = args[0];
const opt = k => { const i = args.indexOf(k); return i > -1 ? args[i + 1] : null; };
const C = JSON.parse(fs.readFileSync(file, 'utf8'));
const DIAS = opt('--dias') ? opt('--dias').split(',').map(Number) : Object.keys(C.dias).map(Number);
const TR = opt('--transcripciones');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'revisor-'));

const filas = []; // {regla, dia, que, estado:'ok'|'bloquea'|'aviso'|'pendiente', detalle}
const add = (regla, dia, que, estado, detalle = '') => filas.push({ regla, dia, que, estado, detalle });
const strip = s => String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

function curl(argsCurl) { try { return execFileSync('curl', ['-sS', '--max-time', '60', ...argsCurl], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { return null; } }
function head(u) { // estado y tipo, sin cookies ni sesión (equivale a «sin iniciar sesión»)
  const out = curl(['-o', '/dev/null', '-L', '-w', '%{http_code} %{content_type}', '-r', '0-1023', u]);
  if (!out) return { code: 0, type: '' }; const [code, type] = out.split(' '); return { code: +code, type: type || '' };
}
function probe(u) { // descarga con TLS verificado, analiza con ffprobe y borra
  const f = path.join(TMP, 'm' + Date.now());
  const ok = curl(['-L', '-o', f, u]); if (ok === null || !fs.existsSync(f)) return null;
  try { return JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_format', '-show_streams', '-show_chapters', '-of', 'json', f], { encoding: 'utf8' })); }
  catch (e) { return null; } finally { fs.rmSync(f, { force: true }); }
}
const fichaSeg = d => { const m = String(d || '').replace(',', '.').match(/([\d.]+)\s*min/); return m ? Math.round(parseFloat(m[1]) * 60) : null; };
const mmss = s => { const m = String(s || '').match(/(\d+):(\d{2})/); return m ? (+m[1]) * 60 + (+m[2]) : null; };
const fmt = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');
const permitido = u => /^(https:\/\/)(files\.leadconnectorhq\.com|assets\.cdn\.filesafe\.space|www\.youtube\.com|youtu\.be|youtube\.com|streamyard\.com|us06web\.zoom\.us)\//.test(u || '');

// Regla 9 (texto) sobre todo el contenido
const todo = JSON.stringify(C);
if (/no trading\s*·\s*no pelotazos/i.test(todo)) add(9, '—', 'Frase prohibida', 'bloquea', '«No trading · No pelotazos» aparece en el contenido');
else add(9, '—', 'Frase prohibida «No trading · No pelotazos»', 'ok');

for (const d of DIAS) {
  const D = C.dias[d]; if (!D) { add(0, d, 'Día', 'bloquea', 'no existe en el archivo'); continue; }
  if (d === 6 && !C.mostrarDia6) { add(0, d, 'Sesión final', 'aviso', 'oculta (mostrarDia6 = false): no se revisa'); continue; }
  // Miniaturas
  for (const k of ['dia' + d, 'vip' + d]) { const u = C.miniaturas[k]; if (!u) { if (k.startsWith('dia') || D.vip) add(7, d, 'Miniatura ' + k, k.startsWith('dia') ? 'bloquea' : 'aviso', 'falta'); continue; }
    const h = head(u); add(7, d, 'Miniatura ' + k, h.code === 200 || h.code === 206 ? 'ok' : 'bloquea', h.code + ' ' + h.type); }
  // Regla 4: «Entrar al directo» lleva a StreamYard (la sesión final va por Zoom)
  if (D.final) add(4, d, 'Enlace de la sesión final', /^https:\/\/us06web\.zoom\.us\//.test(D.live || '') ? 'ok' : 'bloquea', D.live || 'falta');
  else if (/^https:\/\/us06web\.zoom\.us\//.test(D.live || '')) add(4, d, 'Botón «Entrar al directo»', 'aviso', 'esta clase es por Zoom, no por StreamYard: confirmar que es lo previsto · ' + D.live);
  else add(4, d, 'Botón «Entrar al directo» → StreamYard', /^https:\/\/streamyard\.com\//.test(D.live || '') ? 'ok' : (D.live ? 'bloquea' : 'aviso'), D.live || 'FALTA el enlace de StreamYard');
  if (D.live && permitido(D.live)) { const h = head(D.live); if (!(h.code >= 200 && h.code < 400)) add(4, d, 'El enlace del directo responde', 'bloquea', String(h.code)); }
  if (D.vip && !D.final) { add(4, d, 'Botón «Entrar en Zoom» (sesión VIP)', /^https:\/\/us06web\.zoom\.us\//.test(D.zoom || '') ? 'ok' : (D.zoom ? 'bloquea' : 'aviso'), D.zoom || 'FALTA el enlace de Zoom'); }
  // Regla 10: grabaciones de YouTube existen y se pueden ver
  for (const [k, u] of [['clase', D.yt], ['vip', D.vipRec]]) { if (!u) continue;
    const id = (u.match(/(?:live\/|v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{11})/) || [])[1];
    if (!id) { add(10, d, 'Grabación ' + k, 'bloquea', 'no es un enlace de YouTube: ' + u); continue; }
    const o = curl(['-o', '/dev/null', '-w', '%{http_code}', 'https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=' + id]);
    add(10, d, 'Grabación ' + k + ' (' + id + ')', o === '200' ? 'ok' : 'bloquea', o === '200' ? 'se puede incrustar (pública o no listada)' : 'YouTube no da permiso para incrustarla (' + o + '): revisar en YouTube Studio que es pública o no listada y que tiene activado «Permitir inserción»'); }
  const K = C.kit[d] || {};
  if (!Object.keys(K).length) add(0, d, 'Kit postclase', 'aviso', 'todavía no hay kit');
  for (const [s, X] of Object.entries(K)) {
    const tag = s === 'vip' ? 'VIP' : 'clase';
    // Reglas 1 y 2: cápsulas
    (X.videos || []).forEach((v, i) => {
      const que = `Cápsula ${tag} ${i + 1} · ${strip(v.t).slice(0, 50)}`;
      if (!v.mp4) { add(1, d, que, 'aviso', 'fragmento de YouTube (s/e), no MP4 independiente'); return; }
      const h = head(v.mp4);
      if (!(h.code === 200 || h.code === 206) || !/video\/mp4/.test(h.type)) { add(2, d, que, 'bloquea', `no se puede reproducir sin sesión: ${h.code} ${h.type}`); return; }
      const p = probe(v.mp4); if (!p) { add(1, d, que, 'bloquea', 'no se pudo analizar el archivo'); return; }
      const dur = +p.format.duration, tipos = p.streams.map(x => x.codec_type), vc = (p.streams.find(x => x.codec_type === 'video') || {}).codec_name, ac = (p.streams.find(x => x.codec_type === 'audio') || {}).codec_name;
      const extra = tipos.filter(t => t !== 'video' && t !== 'audio'), cap = (p.chapters || []).length;
      const f = fichaSeg(v.d), dif = f == null ? null : Math.abs(dur - f);
      const prob = [];
      if (extra.length) prob.push('pistas extra: ' + extra.join(','));
      if (cap) prob.push(cap + ' capítulos de Zoom');
      if (vc !== 'h264' || (ac && ac !== 'aac')) prob.push(`códec ${vc}/${ac} (en móvil: h264/aac)`);
      if (f != null && dif > 35) prob.push(`dura ${fmt(dur)} y la ficha dice «${v.d}»`);
      add(1, d, que, prob.length ? 'bloquea' : 'ok', prob.length ? prob.join(' · ') : `${fmt(dur)} (ficha «${v.d}»), ${vc}/${ac}, sin pistas extra ni capítulos`);
    });
    // Audio «En 4 minutos»
    if (X.audio) { const h = head(X.audio);
      if (!(h.code === 200 || h.code === 206)) add(2, d, `Audio ${tag}`, 'bloquea', `${h.code} ${h.type}`);
      else { const p = probe(X.audio), dur = p ? +p.format.duration : 0, f = mmss(X.dur);
        add(1, d, `Audio ${tag}`, !p ? 'bloquea' : (f != null && Math.abs(dur - f) > 5 ? 'bloquea' : 'ok'), p ? `${fmt(dur)} (ficha ${X.dur})` : 'no se pudo analizar'); } }
    // Regla 3: guías PDF
    (X.descargas || []).forEach(g => { const h = permitido(g.u) ? head(g.u) : { code: -1 };
      add(3, d, `Guía ${tag} · ${g.t}`, h.code === -1 ? 'pendiente' : ((h.code === 200 || h.code === 206) && /pdf/.test(h.type) ? 'ok' : 'bloquea'), h.code === -1 ? 'dominio no comprobable desde aquí: ' + g.u : `${h.code} ${h.type}`); });
    // Enlaces oficiales: solo forma (son webs de terceros)
    (X.enlaces || []).forEach(g => add(3, d, `Enlace oficial ${tag} · ${g.t}`, /^https:\/\//.test(g.u) ? 'ok' : 'bloquea', g.u));
    // Test: coherencia
    (X.quiz || []).forEach((q, i) => { const bad = !(q.o && q.o[q.c] !== undefined) || (q.v !== undefined && !(X.videos || [])[q.v]);
      if (bad) add(8, d, `Test ${tag} · pregunta ${i + 1}`, 'bloquea', 'respuesta correcta o vídeo de repaso inexistente'); });
    // Regla 8: cifras del resumen presentes en la transcripción
    const textos = [...(X.ideas || []), ...(X.nota || [])].map(strip).join(' ');
    const cifras = [...new Set((textos.match(/\d+(?:[.,]\d+)?/g) || []).filter(n => n.length > 0))];
    const tf = TR && path.join(TR, `${d}-${s}.txt`);
    if (tf && fs.existsSync(tf)) { const T = fs.readFileSync(tf, 'utf8').toLowerCase();
      const faltan = cifras.filter(n => !T.includes(n.replace(',', '.')) && !T.includes(n.replace('.', ',')) && !T.includes(n));
      add(8, d, `Cifras del resumen ${tag} en la transcripción`, faltan.length ? 'bloquea' : 'ok', faltan.length ? 'no aparecen: ' + faltan.join(', ') : `${cifras.length} cifras comprobadas`);
    } else add(8, d, `Cifras del resumen ${tag} en la transcripción`, 'pendiente', cifras.length ? `sin transcripción para comprobar: ${cifras.join(', ')}` : 'el resumen no tiene cifras');
  }
}
fs.rmSync(TMP, { recursive: true, force: true });

const n = e => filas.filter(f => f.estado === e).length;
const icon = { ok: '✓', bloquea: '✗ BLOQUEA', aviso: '⚠ aviso', pendiente: '… pendiente' };
let md = `# Revisión ${C.edicion.toUpperCase()} v${C.version} · días ${DIAS.join(', ')} · ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC\n\n`;
md += `**Resultado: ${n('bloquea') ? 'BLOQUEADO' : 'APROBADO'}** · ${n('ok')} correctas · ${n('bloquea')} bloquean · ${n('aviso')} avisos · ${n('pendiente')} pendientes\n\n`;
md += `Reglas 5, 6 y 7 (píxel, trazabilidad, carga en móvil y días anteriores iguales) se comprueban sobre la página con \`tools/probar_pagina.cjs\`.\n\n| Regla | Día | Qué | Estado | Detalle |\n|---|---|---|---|---|\n`;
const orden = { bloquea: 0, aviso: 1, pendiente: 2, ok: 3 };
filas.sort((a, b) => orden[a.estado] - orden[b.estado] || String(a.dia).localeCompare(String(b.dia)) || a.regla - b.regla)
  .forEach(f => { md += `| ${f.regla || '—'} | ${f.dia} | ${f.que.replace(/\|/g, '/')} | ${icon[f.estado]} | ${String(f.detalle).replace(/\|/g, '/')} |\n`; });
const out = opt('--salida'); if (out) { fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, md); }
console.log(md.split('\n').slice(0, 3).join('\n'));
console.log(filas.filter(f => f.estado === 'bloquea').map(f => `  ✗ día ${f.dia} · ${f.que}: ${f.detalle}`).join('\n'));
process.exit(n('bloquea') ? 1 : 0);
