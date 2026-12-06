// Prueba la página del Área VIP en todas las ediciones, días, momentos y pantallas (vista de equipo, sin red).
// Comprueba: errores JS, desbordes horizontales y que TODO el contenido de cada edición aparece en algún estado.
// Uso: node tools/probar_pagina.cjs pagina/area-vip.html
const { chromium } = require('playwright'); const fs = require('fs');
const FILE = process.argv[2] || 'pagina/area-vip.html';
const ORIGIN = 'https://empieza.metapro.academy';
const strip = s => String(s).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
(async () => {
  const html = fs.readFileSync(FILE, 'utf8');
  const b = await chromium.launch(); let fallos = 0; const resumen = [];
  for (const ed of ['fp33', 'fp34']) {
    const C = JSON.parse(fs.readFileSync(ed + '.json', 'utf8'));
    for (const w of [1280, 390]) {
      const ctx = await b.newContext({ viewport: { width: w, height: 900 } });
      await ctx.route('**/*', r => { const u = r.request().url(); if (u.startsWith(ORIGIN + '/area-vip')) return r.fulfill({ contentType: 'text/html', body: html }); return r.abort(); });
      const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
      await p.goto(ORIGIN + '/area-vip?revision=mp33equipo&ed=' + ed);
      await p.evaluate(() => { localStorage.setItem('vipTel', '34600000000'); localStorage.setItem('vipName', 'Laura'); localStorage.setItem('vipStyle', 'activo'); });
      const texto = new Set(), enlaces = new Set(); let desb = 0, estados = 0;
      const n = Object.keys(C.dias).length;
      for (const ph of ['previo', 'antes', 'directo', 'vip', 'despues']) for (let d = 1; d <= n; d++) {
        await p.evaluate(([d, ph]) => { localStorage.setItem('pvDay', d); localStorage.setItem('pvPh', ph); }, [d, ph]);
        await p.reload(); await p.waitForTimeout(60);
        const snap = async () => { estados++; const r = await p.evaluate(() => ({ t: document.body.innerText, a: [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')), ids: [...document.querySelectorAll('[id]')].map(e => e.id), ov: document.documentElement.scrollWidth > innerWidth + 1 }));
          r.t.split('\n').forEach(l => texto.add(l.replace(/\s+/g, ' ').trim())); r.a.forEach(x => enlaces.add(x)); r.ids.forEach(x => enlaces.add('#' + x)); if (r.ov) desb++; };
        for (const nv of ['hoy', 'clases', 'recursos', 'tests', 'brain', 'admision']) { await p.evaluate(nv => nav(nv), nv); await snap(); }
        for (let v = 1; v <= n; v++) for (const tab of ['clase', 'vip', 'repaso', 'tests', 'descargas']) {
          await p.evaluate(([v, tab]) => setView(v, tab), [v, tab]); await snap();
          if (tab === 'repaso' || tab === 'tests') { await p.evaluate(tab => { if (tab === 'repaso') S.rep = 'vip'; else S.tsec = 'vip'; render(true); }, tab); await snap(); }
          if (tab === 'clase' || tab === 'vip') { const k = v + '-' + tab; const nvid = await p.evaluate(k => { const K = kitOf(k); return (K.videos || []).length; }, k);
            for (let i = 0; i < nvid; i++) { await p.evaluate(([k, i]) => pickVideo(k, i), [k, i]); await snap(); } }
        }
      }
      // ¿falta algo del contenido?
      const all = [...texto].join('\n'); const falta = [];
      const tiene = s => all.includes(strip(s).slice(0, 60));
      for (const [k, D] of Object.entries(C.dias)) { if (+k === 6 && !C.mostrarDia6) continue;
        if (!tiene(D.title)) falta.push('título día ' + k);
        for (const u of [D.live, D.zoom]) if (u && !enlaces.has(u)) falta.push('enlace día ' + k + ': ' + u);
        if (D.opinion && !enlaces.has(D.opinion)) falta.push('cuestionario día ' + k);
        if (D.yt && /youtu/.test(D.yt) && !enlaces.has('#lthumb-' + k)) falta.push('grabación clase día ' + k);
        if (D.vipRec && !enlaces.has('#vthumb-' + k)) falta.push('grabación VIP día ' + k);
      }
      for (const [k, K] of Object.entries(C.kit)) { if (+k === 6 && !C.mostrarDia6) continue; for (const [s, X] of Object.entries(K)) {
        (X.videos || []).forEach(x => { if (!tiene(x.t)) falta.push(`vídeo ${k}-${s}: ${x.t}`); });
        (X.ideas || []).forEach(x => { if (!tiene(x.replace(/^\s*<(strong|b)>.*?<\/\1>\s*:?\s*/s, '').replace(/^[:;,.\s]+/, '').slice(1))) falta.push(`idea ${k}-${s}: ${strip(x).slice(0, 40)}`); });
        (X.nota || []).forEach(x => { if (!tiene(x.replace(/^\s*<(strong|b)>.*?<\/\1>\s*:?\s*/s, '').replace(/^[:;,.\s]+/, '').slice(1))) falta.push(`nota ${k}-${s}: ${strip(x).slice(0, 40)}`); });
        (X.checklist || []).forEach(x => { if (!tiene(x)) falta.push(`checklist ${k}-${s}: ${x}`); });
        if ((X.quiz || []).length && !tiene(X.quiz[0].q)) falta.push(`test ${k}-${s}`);
        (X.descargas || []).forEach(x => { if (!enlaces.has(x.u)) falta.push(`guía ${k}-${s}: ${x.t}`); });
        (X.enlaces || []).forEach(x => { if (!enlaces.has(x.u)) falta.push(`enlace oficial ${k}-${s}: ${x.t}`); });
        if (X.audio && !enlaces.has('#aplay-' + k + '-' + s)) falta.push(`audio ${k}-${s}`);
      } }
      if (C.previa && !enlaces.has(C.previa.zoom)) falta.push('zoom onboarding');
      if (C.whatsapp && !enlaces.has(C.whatsapp)) falta.push('grupo WhatsApp');
      const ok = !errs.length && !desb && !falta.length; if (!ok) fallos++;
      resumen.push(`${ed} · ${w}px · ${estados} estados · errores JS ${errs.length} · desbordes ${desb} · contenido que falta ${falta.length}`);
      if (errs.length) console.log(errs.slice(0, 3)); if (falta.length) console.log(falta.slice(0, 15));
      await ctx.close();
    }
  }
  const src = fs.readFileSync(FILE, 'utf8');
  resumen.push(`GTM dentro del bloque: ${(src.match(/GTM-WVQ85GK7/g) || []).length} (debe ser 0: lo pone el funnel) · marca «Trazabilidad de visionado (v1»: ${src.includes('Trazabilidad de visionado (v1') ? 'sí' : 'NO'}`);
  console.log(resumen.join('\n')); await b.close(); process.exit(fallos ? 1 : 0);
})();
