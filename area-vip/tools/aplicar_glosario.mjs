// Aplica el glosario de transcripción del Área VIP a una transcripción.
// Uso: node tools/aplicar_glosario.mjs entrada.txt salida.txt
//   Escribe la transcripción corregida y muestra cuántas correcciones de cada término se han hecho.
import fs from 'node:fs';
const [,, inp, out] = process.argv;
const G = JSON.parse(fs.readFileSync(new URL('../glosario.json', import.meta.url), 'utf8'));
let t = fs.readFileSync(inp, 'utf8');
const cuenta = {};
for (const [grupo, reglas] of Object.entries(G)) {
  if (!Array.isArray(reglas)) continue;
  for (const [patron, bueno] of reglas) {
    const B = '(?:(?<![\\p{L}\\p{N}])(?=[\\p{L}\\p{N}])|(?<=[\\p{L}\\p{N}])(?![\\p{L}\\p{N}]))'; // límite de palabra con tildes
    const re = new RegExp(patron.split('\\b').join(B), 'giu');
    t = t.replace(re, (...m) => {
      // conserva la mayúscula inicial de frase si el término es un nombre común
      const orig = m[0]; let rep = bueno.replace(/\$(\d)/g, (_, i) => m[+i] || '');
      if (/^[a-záéíóúñ]/.test(rep) && /^[A-ZÁÉÍÓÚÑ]/.test(orig)) rep = rep.charAt(0).toUpperCase() + rep.slice(1);
      if (orig !== rep) cuenta[bueno] = (cuenta[bueno] || 0) + 1;
      return rep;
    });
  }
}
fs.writeFileSync(out, t);
const total = Object.values(cuenta).reduce((a, b) => a + b, 0);
console.log(`${total} correcciones` + (total ? ': ' + Object.entries(cuenta).map(([k, v]) => `${k} ×${v}`).join(', ') : ''));
