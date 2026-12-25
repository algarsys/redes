// Graba una partida de Une los puntos en tirayafloja.com: el equipo azul (izquierda) une los puntos en orden y sale el
// dibujo; el naranja no juega. Para Reels a pantalla casi completa: se recorta solo el panel azul.
// Uso: node herramientas/graba-unepuntos.js <carpeta_salida> [ms_entre_puntos] [rondas] [modo: Mezcla, Números, Hacia atrás, Letras, Saltos]   (deja video.webm y marcas.json)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const out = path.resolve(process.argv[2] || 'vpuntos'); fs.mkdirSync(out, { recursive: true });
const PASO = +(process.argv[3] || 380), RONDAS = +(process.argv[4] || 1), MODO = process.argv[5] || '';
(async () => {
  const b = await chromium.launch(); const W = 1280, H = 800;
  const ctx = await b.newContext({ viewport: { width: W, height: H }, recordVideo: { dir: out, size: { width: W, height: H } } });
  const t0 = Date.now(); const t = () => (Date.now() - t0) / 1000; const p = await ctx.newPage();
  await p.goto('https://www.tirayafloja.com/juegos/unepuntos.html', { waitUntil: 'networkidle', timeout: 60000 }); await p.waitForTimeout(1500);
  if (MODO) await p.evaluate(m => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === m); if (b) b.click(); }, MODO);
  await p.waitForTimeout(300);
  await p.click('#btnStart'); await p.waitForTimeout(2200);
  const m = { inicio: t(), rondas: [] };
  for (let r = 0; r < RONDAS; r++) {
    const ronda = { empieza: t() };
    const pts = await p.evaluate(() => [...document.querySelectorAll('svg.lienzo')[0].querySelectorAll('g.pt')].map(g => { const c = g.querySelector('circle.dot').getBoundingClientRect(); return { n: g.querySelector('text').textContent.trim(), x: c.x + c.width / 2, y: c.y + c.height / 2 }; }).map((q, i) => ({ ...q, i })));
    const num = pts.every(q => /^\d+$/.test(q.n)); const orden = pts.map(q => q);
    if (num) orden.sort((a, b) => (+a.n) - (+b.n)); else orden.sort((a, b) => a.n.localeCompare(b.n, 'es'));
    const pista = await p.evaluate(() => { const e = [...document.querySelectorAll('*')].find(x => x.children.length === 0 && /→/.test(x.textContent) && x.getBoundingClientRect().x < 640); return e ? e.parentElement.textContent : ''; });
    const ns = (pista.match(/\d+/g) || []).map(Number); if (num && ns.length > 1 && ns[0] > ns[1]) orden.reverse();
    ronda.pista = pista.trim();
    pts.length = 0; pts.push(...orden); ronda.puntos = pts.length;
    await p.mouse.move(pts[0].x, pts[0].y);
    for (const q of pts) { await p.mouse.move(q.x, q.y, { steps: 6 }); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(PASO); }
    ronda.ultimo = t(); await p.waitForTimeout(3200); ronda.fin = t(); m.rondas.push(ronda);
  }
  await p.screenshot({ path: path.join(out, 'fin.png') });
  const v = p.video(); await ctx.close(); fs.renameSync(await v.path(), path.join(out, 'video.webm'));
  fs.writeFileSync(path.join(out, 'marcas.json'), JSON.stringify(m, null, 1)); console.log(JSON.stringify(m)); await b.close();
})();
