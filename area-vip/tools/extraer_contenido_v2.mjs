// Extrae el contenido de cada edición (FP33 / FP34) del código actual del Área VIP (dic 2026).
// Uso: node extraer_contenido_v2.mjs <pagina.html> <fp33|fp34> <salida.json>
import fs from 'node:fs';
import vm from 'node:vm';
const [,, src, ed, out] = process.argv;
const html = fs.readFileSync(src, 'utf8');
const js = html.slice(html.lastIndexOf('<script>') + 8, html.lastIndexOf('</script>'));
let code = js.slice(js.indexOf('const PEND'), js.indexOf('function apiJsonp'));
code = code.split('\n').filter(l => !/^(if\(PREVIEW\)|clock\(\);|S\.view=|if\(S\.tel\))/.test(l)).join('\n')
  .replace(/^const (BRAIN_URL|SEC|API|LS|S)\b.*$/mg, '').replace(/^function (madridNow|clock)\([\s\S]*?\n\}\n/mg, '');
const store = { vipEd: ed };
const ctx = { location: { search: '' }, URLSearchParams, localStorage: { getItem: k => store[k] ?? null, setItem() {} } };
vm.createContext(ctx);
vm.runInContext(`const LS={get(){return ''}};const S={};` + code +
  `;globalThis.__o={ED,FINAL34,SHOW_DAY6,THUMB,DAYS,KIT,WA_URL,ONB:(typeof ONB34!=='undefined'?ONB34:null)};`, ctx);
const o = ctx.__o;
const mes = ed === 'fp34' ? '12' : '11';
const dias = {};
for (const [k, d] of Object.entries(o.DAYS)) dias[k] = { fecha: `2026-${mes}-${String(d.num).padStart(2, '0')}`, ...d };
const data = { formato: 1, edicion: ed, version: 1, publicado: new Date().toISOString(),
  nota: 'Extraído del código publicado el 6 dic 2026.', mostrarDia6: o.SHOW_DAY6, whatsapp: o.WA_URL,
  previa: ed === 'fp34' ? o.ONB : null, miniaturas: o.THUMB, dias, kit: JSON.parse(JSON.stringify(o.KIT)) };
fs.writeFileSync(out, JSON.stringify(data, null, 1) + '\n');
console.log(ed, 'días', Object.keys(dias).length, '· kits', Object.keys(data.kit).join(',') || 'ninguno', '· día6 visible', data.mostrarDia6, '· WA', data.whatsapp.slice(0, 40));
