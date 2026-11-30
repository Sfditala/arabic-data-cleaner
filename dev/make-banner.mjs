// Writes assets/banner.svg.   node dev/make-banner.mjs
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'banner.svg');
const SANS = 'Segoe UI, Inter, Helvetica, Arial, sans-serif', MONO = 'Consolas, Menlo, monospace', A = '#fbbf24';
const steps = ['Upload the file', 'AI plans from 20 rows', 'Owner approves', 'Code cleans every row', 'Sheet + change log'];
const x0 = 120, x1 = 1080, gap = (x1 - x0) / (steps.length - 1);
const boxes = steps.map((s, i) => { const x = x0 + i * gap;
  return `<rect class="pulse" style="animation-delay:${i}s" x="${x - 30}" y="214" width="60" height="60" rx="14" fill="#161616" stroke="#3a3a3a" stroke-width="2"/>`
    + `<circle cx="${x}" cy="244" r="8" fill="${i === 3 ? A : '#6b7280'}"/><text x="${x}" y="302" text-anchor="middle" font-family="${SANS}" font-size="17" fill="#d0d0d0">${s}</text>`; }).join('');
writeFileSync(out, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 340" width="1200" height="340" role="img" aria-label="A customer file goes from 46% to 93% clean. The AI plans from 20 rows, the owner approves, and code cleans every row with every change logged.">`
  + `<style>.pulse{animation:p 6.5s infinite both}.dot{offset-path:path('M${x0} 244 H${x1}');animation:m 6.5s infinite linear}@keyframes m{0%{offset-distance:0%;opacity:0}4%{opacity:1}72%{offset-distance:100%;opacity:1}78%,100%{offset-distance:100%;opacity:0}}@keyframes p{0%,100%{stroke:#3a3a3a}6%,16%{stroke:${A}}26%{stroke:#3a3a3a}}@media (prefers-reduced-motion:reduce){.pulse,.dot{animation:none}.dot{opacity:0}}</style>`
  + `<defs><pattern id="g" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="#fff" fill-opacity=".07"/></pattern></defs>`
  + `<rect width="1200" height="340" rx="18" fill="#0a0a0a"/><rect width="1200" height="340" rx="18" fill="url(#g)"/>`
  + `<text x="60" y="100" font-family="${SANS}" font-size="52" font-weight="650" letter-spacing="-2" fill="#f5f5f5">From 46% to <tspan fill="${A}">93% clean.</tspan></text>`
  + `<text x="62" y="146" font-family="${MONO}" font-size="19" fill="#a1a1a1">Arabic customer data, cleaned. Nothing changes until the owner says yes.</text>`
  + `<path d="M${x0} 244 H${x1}" stroke="#fff" stroke-opacity=".22" stroke-width="2"/>${boxes}<circle class="dot" r="6" fill="${A}"/></svg>`);
console.log('assets/banner.svg');
