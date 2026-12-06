// Monta la página final del Área VIP: plantilla + copia del contenido de cada edición.
// Uso: node tools/construir_pagina_v2.mjs  → pagina/area-vip.html
import fs from 'node:fs';
const dir = new URL('..', import.meta.url);
const tpl = fs.readFileSync(new URL('pagina/area-vip.tpl.html', dir), 'utf8');
const j = f => JSON.stringify(JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8'))).replace(/<\//g, '<\\/');
let out = tpl.replace('/*__BASE_FP33__*/null', j('fp33.json')).replace('/*__BASE_FP34__*/null', j('fp34.json'));
if (out.includes('__BASE_')) throw new Error('marcador sin sustituir');
fs.writeFileSync(new URL('pagina/area-vip.html', dir), out);
// copia para la dirección de prueba (GitHub Pages → empieza.metapro.academy/area-vip-nueva)
const prueba = new URL('../area-vip-nueva/', dir); fs.mkdirSync(prueba, { recursive: true }); fs.writeFileSync(new URL('index.html', prueba), out);
const js = out.slice(out.lastIndexOf('<script>') + 8, out.lastIndexOf('</script>'));
new Function(js);
console.log('OK pagina/area-vip.html', Math.round(out.length / 1024), 'KB ·', out.split('\n').length, 'líneas · sintaxis correcta');
