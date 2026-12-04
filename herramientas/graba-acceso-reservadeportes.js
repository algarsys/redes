// Graba el paso 2 de reservadeportes.com/demo-interactiva/ ("A su hora, la pista se abre sola"): llega la hora, se abre
// desde la app (puerta y luz), corre el reloj hasta el final y se apaga todo solo. Cada toque, con un círculo naranja.
// Uso: node herramientas/graba-acceso-reservadeportes.js <carpeta_salida>   (deja video.webm, acceso.json con la caja y los tiempos, y fin.png)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const out = path.resolve(process.argv[2] || 'vacceso'); fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(); const W = 1360, H = 900;
  const ctx = await b.newContext({ viewport: { width: W, height: H }, recordVideo: { dir: out, size: { width: W, height: H } } });
  const t0 = Date.now(); const p = await ctx.newPage(); const t = () => (Date.now() - t0) / 1000;
  await p.goto('https://www.reservadeportes.com/demo-interactiva/', { waitUntil: 'networkidle', timeout: 60000 });
  await p.addStyleTag({ content: 'header,.dm-stepbar{visibility:hidden !important} .toque{position:fixed;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;background:rgba(245,130,31,.45);border:4px solid #F5821F;pointer-events:none;z-index:99999;animation:tq .7s ease-out forwards}@keyframes tq{0%{transform:scale(.4);opacity:1}100%{transform:scale(1.5);opacity:0}}' });
  await p.evaluate(() => {
    document.querySelectorAll('.reveal').forEach(e => e.classList.add('in'));
    addEventListener('pointerdown', e => { const d = document.createElement('div'); d.className = 'toque'; d.style.left = e.clientX + 'px'; d.style.top = e.clientY + 'px'; document.body.appendChild(d); setTimeout(() => d.remove(), 800); }, true);
    const s = document.querySelector('#acceso .dm-access'); window.scrollTo(0, s.getBoundingClientRect().top + scrollY - (innerHeight - s.offsetHeight) / 2);
  });
  await p.waitForTimeout(1500);
  const box = await (await p.$('#acceso .dm-access')).boundingBox();
  const sim = await (await p.$('#dmSim')).boundingBox();
  const m = { ini: t() };
  const toca = async sel => { await p.hover(sel); await p.waitForTimeout(300); await p.click(sel); };
  await p.waitForTimeout(1200);
  m.llega = t(); await toca('#acceso .dm-time__marks button[data-t="2"]'); await p.waitForTimeout(1600);
  m.abre = t(); await toca('#dmOpen'); await p.waitForTimeout(2500);
  m.reloj = t();
  for (let v = 4; v <= 22; v++) { await p.evaluate(v => { const r = document.getElementById('dmRange'); r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); }, v); await p.waitForTimeout(170); }
  m.fin = t(); await p.waitForTimeout(3500);
  m.cierre = t();
  await p.screenshot({ path: path.join(out, 'fin.png') });
  const v = p.video(); await ctx.close(); const vp = await v.path();
  fs.renameSync(vp, path.join(out, 'video.webm'));
  fs.writeFileSync(path.join(out, 'acceso.json'), JSON.stringify({ box, sim, marcas: m }, null, 1));
  console.log(JSON.stringify({ box, sim, marcas: m })); await b.close();
})();
