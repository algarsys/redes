// Graba el paso 3 de reservadeportes.com/demo-interactiva/ ("Tu equipo lo lleva todo desde un panel"): recorre las
// pestañas del panel (Calendario, Accesos, Contabilidad, Estadísticas, Usuarios) y valida un empadronamiento.
// Cada toque, con un círculo naranja.
// Uso: node herramientas/graba-gestion-reservadeportes.js <carpeta_salida>   (deja video.webm y gestion.json con la caja y los tiempos)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const out = path.resolve(process.argv[2] || 'vgestion'); fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(); const W = 1360, H = 900;
  const ctx = await b.newContext({ viewport: { width: W, height: H }, recordVideo: { dir: out, size: { width: W, height: H } } });
  const t0 = Date.now(); const p = await ctx.newPage(); const t = () => (Date.now() - t0) / 1000;
  await p.goto('https://www.reservadeportes.com/demo-interactiva/', { waitUntil: 'networkidle', timeout: 60000 });
  await p.addStyleTag({ content: 'header,.dm-stepbar{visibility:hidden !important} .toque{position:fixed;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;background:rgba(245,130,31,.45);border:4px solid #F5821F;pointer-events:none;z-index:99999;animation:tq .7s ease-out forwards}@keyframes tq{0%{transform:scale(.4);opacity:1}100%{transform:scale(1.5);opacity:0}}' });
  await p.evaluate(() => {
    document.querySelectorAll('.reveal').forEach(e => e.classList.add('in'));
    addEventListener('pointerdown', e => { const d = document.createElement('div'); d.className = 'toque'; d.style.left = e.clientX + 'px'; d.style.top = e.clientY + 'px'; document.body.appendChild(d); setTimeout(() => d.remove(), 800); }, true);
    const s = document.querySelector('#adFull'); window.scrollTo(0, s.getBoundingClientRect().top + scrollY - Math.max(0, (innerHeight - s.offsetHeight) / 2));
  });
  await p.waitForTimeout(1500);
  const box = await (await p.$('#adFull')).boundingBox();
  const m = { ini: t() };
  const toca = async sel => { await p.hover(sel); await p.waitForTimeout(350); await p.click(sel); };
  await p.waitForTimeout(1500);
  for (const k of ['acc', 'con', 'est', 'usu']) { m[k] = t(); await toca('#adt-' + k); await p.waitForTimeout(2600); }
  const val = await p.$('#adp-usu button:has-text("Validar")');
  if (val) { m.valida = t(); await val.hover(); await p.waitForTimeout(350); await val.click(); await p.waitForTimeout(2800); }
  m.fin = t();
  const v = p.video(); await ctx.close(); const vp = await v.path();
  fs.renameSync(vp, path.join(out, 'video.webm'));
  fs.writeFileSync(path.join(out, 'gestion.json'), JSON.stringify({ box, marcas: m }, null, 1));
  console.log(JSON.stringify({ box, marcas: m })); await b.close();
})();
