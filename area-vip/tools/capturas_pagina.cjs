const { chromium } = require('playwright'); const fs = require('fs');
const html = fs.readFileSync('pagina/area-vip.html', 'utf8'); const ORIGIN = 'https://empieza.metapro.academy';
const shots = [
  ['movil-1-acceso', 390, 'fp34', null, null, "logout()"],
  ['movil-2-hoy-fp34-antes-de-empezar', 390, 'fp34', 1, 'previo', "nav('hoy')"],
  ['movil-3-hoy-fp34-dia1-en-directo', 390, 'fp34', 1, 'directo', "nav('hoy')"],
  ['movil-4-fp33-dia2-clase', 390, 'fp33', 3, 'antes', "setView(2,'clase')"],
  ['movil-5-fp33-dia2-repaso', 390, 'fp33', 3, 'antes', "setView(2,'repaso')"],
  ['movil-6-fp33-dia2-tests', 390, 'fp33', 3, 'antes', "setView(2,'tests')"],
  ['escritorio-1-hoy-fp34-dia1-antes', 1280, 'fp34', 1, 'antes', "nav('hoy')"],
  ['escritorio-2-hoy-fp33-dia3-sesion-vip', 1280, 'fp33', 3, 'vip', "nav('hoy')"],
  ['escritorio-3-fp33-dia2-clase', 1280, 'fp33', 3, 'antes', "setView(2,'clase')"],
  ['escritorio-4-fp33-recursos', 1280, 'fp33', 3, 'antes', "nav('recursos')"],
];
(async () => { const b = await chromium.launch();
  for (const [n, w, ed, d, ph, act] of shots) {
    const ctx = await b.newContext({ viewport: { width: w, height: w < 500 ? 844 : 1000 }, deviceScaleFactor: 2 });
    await ctx.route('**/*', r => { const u = r.request().url(); if (u.startsWith(ORIGIN + '/area-vip')) return r.fulfill({ contentType: 'text/html', body: html });
      if (/files\.leadconnectorhq\.com|fonts\.(googleapis|gstatic)\.com/.test(u)) return r.continue(); return r.abort(); });
    const p = await ctx.newPage();
    await p.goto(ORIGIN + '/area-vip?revision=mp33equipo&ed=' + ed);
    await p.evaluate(([d, ph]) => { localStorage.setItem('vipTel', '34600000000'); localStorage.setItem('vipName', 'Laura'); localStorage.setItem('vipStyle', 'activo'); if (d) { localStorage.setItem('pvDay', d); localStorage.setItem('pvPh', ph); } }, [d, ph]);
    await p.reload(); await p.waitForLoadState('networkidle').catch(() => {});
    await p.evaluate(act); await p.evaluate(() => { const b = document.getElementById('pvbar'); if (b) b.remove(); document.querySelectorAll('.tk-pista').forEach(x => x.style.animation = 'none'); });
    await p.waitForTimeout(1200);
    await p.screenshot({ path: 'pagina/capturas/' + n + '.png' }); console.log(n); await ctx.close(); }
  await b.close(); })();
