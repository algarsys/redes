// Graba el paso 1 de reservadeportes.com/demo-interactiva/ con la tarifa: el vecino elige pádel y hora, y en "Tu reserva"
// se cambia "Reservar como" entre Empadronado y No empadronado (el total cambia solo); al final paga y entra en el panel.
// Uso: node herramientas/graba-tarifa-reservadeportes.js <carpeta_salida>   (deja video.webm, tarifa.json con cajas y tiempos, y fin.png)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const out = path.resolve(process.argv[2] || 'vtarifa'); fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(); const W = 1360, H = 900;
  const ctx = await b.newContext({ viewport: { width: W, height: H }, recordVideo: { dir: out, size: { width: W, height: H } } });
  const t0 = Date.now(); const p = await ctx.newPage(); const t = () => (Date.now() - t0) / 1000;
  await p.goto('https://www.reservadeportes.com/demo-interactiva/', { waitUntil: 'networkidle', timeout: 60000 });
  await p.addStyleTag({ content: 'header,.dm-stepbar{visibility:hidden !important} .toque{position:fixed;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;background:rgba(245,130,31,.45);border:4px solid #F5821F;pointer-events:none;z-index:99999;animation:tq .7s ease-out forwards}@keyframes tq{0%{transform:scale(.4);opacity:1}100%{transform:scale(1.5);opacity:0}}' });
  await p.evaluate(() => {
    document.querySelectorAll('.reveal').forEach(e => e.classList.add('in'));
    addEventListener('pointerdown', e => { const d = document.createElement('div'); d.className = 'toque'; d.style.left = e.clientX + 'px'; d.style.top = e.clientY + 'px'; document.body.appendChild(d); setTimeout(() => d.remove(), 800); }, true);
    const s = document.querySelector('#reserva .dm-tarifa'); window.scrollTo(0, s.getBoundingClientRect().top + scrollY - 40);
  });
  await p.waitForTimeout(1500);
  const caja = async s => (await p.$(s)).boundingBox();
  const cajas = { tarifa: await caja('#reserva .dm-tarifa'), movil: await caja('#dmPhone'), cuerpo: await caja('#reserva .dm-stage__body') };
  const m = { ini: t() };
  const toca = async sel => { await p.hover(sel); await p.waitForTimeout(250); await p.click(sel); };
  await p.waitForTimeout(800);
  m.padel = t(); await toca('#dmPhone .ap-tile--padel'); await p.waitForTimeout(1400);
  m.hora = t(); await toca('#dmPhone .ap-slot[data-p="2"][data-h="18:00"]'); await p.waitForTimeout(1800);
  m.noemp = t(); await toca('#reserva .dm-tarifa button[data-tarifa="noemp"]'); await p.waitForTimeout(2000);
  m.emp = t(); await toca('#reserva .dm-tarifa button[data-tarifa="emp"]'); await p.waitForTimeout(2000);
  m.pagar = t(); await toca('#apPagar'); await p.waitForTimeout(3500);
  m.fin = t();
  await p.screenshot({ path: path.join(out, 'fin.png') });
  const v = p.video(); await ctx.close(); const vp = await v.path();
  fs.renameSync(vp, path.join(out, 'video.webm'));
  fs.writeFileSync(path.join(out, 'tarifa.json'), JSON.stringify({ cajas, marcas: m }, null, 1));
  console.log(JSON.stringify({ cajas, marcas: m })); await b.close();
})();
