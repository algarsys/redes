// Graba el paso 2 de reservadeportes.com/demo-interactiva/ en modo "Teclado de acceso": prueba el código antes de
// hora (rechazado), a su hora (se abre) y cuando la reserva ha terminado (rechazado). Cada toque, con un círculo naranja.
// Uso: node herramientas/graba-teclado-reservadeportes.js <carpeta_salida>   (deja video.webm, teclado.json y fotos por momento)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const out = path.resolve(process.argv[2] || 'vteclado'); fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(); const W = 2176, H = 1440; // página al 160 % para que se lea en el móvil
  const ctx = await b.newContext({ viewport: { width: W, height: H }, recordVideo: { dir: out, size: { width: W, height: H } } });
  const t0 = Date.now(); const p = await ctx.newPage(); const t = () => (Date.now() - t0) / 1000;
  await p.goto('https://www.reservadeportes.com/demo-interactiva/', { waitUntil: 'networkidle', timeout: 60000 });
  await p.addStyleTag({ content: 'html{zoom:1.6} header,.dm-stepbar{visibility:hidden !important} .toque{position:fixed;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:rgba(245,130,31,.45);border:4px solid #F5821F;pointer-events:none;z-index:99999;animation:tq .6s ease-out forwards}@keyframes tq{0%{transform:scale(.4);opacity:1}100%{transform:scale(1.5);opacity:0}}' });
  await p.click('#dmSim button[data-modo="teclado"]');
  await p.evaluate(() => {
    document.querySelectorAll('.reveal').forEach(e => e.classList.add('in'));
    addEventListener('pointerdown', e => { const d = document.createElement('div'); d.className = 'toque'; d.style.left = e.clientX + 'px'; d.style.top = e.clientY + 'px'; document.body.appendChild(d); setTimeout(() => d.remove(), 700); }, true);
    const s = document.querySelector('#dmSim'); window.scrollTo(0, s.getBoundingClientRect().top + scrollY - (innerHeight - s.offsetHeight) / 2);
  });
  await p.waitForTimeout(1500);
  const caja = async s => (await p.$(s)).boundingBox();
  const m = { ini: t() };
  const codigo = async () => { for (const k of '4827') { await p.click(`.dm-keypad__keys button:text-is("${k}")`); await p.waitForTimeout(260); } }; // con la cuarta cifra se valida solo
  const hora = async (a, z, ms) => { for (let v = a; v <= z; v++) { await p.evaluate(v => { const r = document.getElementById('dmRange'); r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); }, v); await p.waitForTimeout(ms); } };
  const foto = n => p.screenshot({ path: path.join(out, n + '.png') });
  await p.waitForTimeout(900);
  m.antes = t(); await codigo(); await p.waitForTimeout(700); await foto('antes'); await p.waitForTimeout(1300);
  m.llega = t(); await hora(1, 3, 250); await p.waitForTimeout(400);
  m.abre = t(); await codigo(); await p.waitForTimeout(700); await foto('abre'); await p.waitForTimeout(1500);
  m.reloj = t(); await hora(4, 22, 130); await p.waitForTimeout(500);
  m.fin = t(); await codigo(); await p.waitForTimeout(700); await foto('fin'); await p.waitForTimeout(1800);
  m.cierre = t();
  const sim = await caja('#dmSim'), log = await caja('.dm-log'), barra = await caja('#dmSim .sim__bar'), pista = await caja('#dmSim .sim__stage');
  const v = p.video(); await ctx.close(); const vp = await v.path();
  fs.renameSync(vp, path.join(out, 'video.webm'));
  fs.writeFileSync(path.join(out, 'teclado.json'), JSON.stringify({ sim, log, barra, pista, marcas: m }, null, 1));
  console.log(JSON.stringify({ sim, log, barra, pista, marcas: m })); await b.close();
})();
