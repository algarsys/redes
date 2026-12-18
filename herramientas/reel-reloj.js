// Reel fotograma a fotograma de una plantilla con window.monta(d) (devuelve la duración) y window.escena(t).
// Uso: node herramientas/reel-reloj.js marcas/tirayafloja/plantilla-reel-reloj.html datos.json reel.mp4 [portada.jpg segundo]
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs');
(async () => {
  const [, , html, datos, out, port, seg] = process.argv; const FPS = 30;
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto('file://' + path.resolve(html)); await p.evaluate(() => document.fonts.ready);
  const d = await p.evaluate(d => window.monta(d), JSON.parse(fs.readFileSync(datos, 'utf8')));
  await p.evaluate(() => window.escena(0)); await p.waitForTimeout(500);
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '' + FPS, '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-vf', 'scale=in_range=pc:out_range=tv', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < Math.round(d * FPS); i++) { await p.evaluate(t => window.escena(t), i / FPS); const s = await p.screenshot({ type: 'jpeg', quality: 95 }); if (!ff.stdin.write(s)) await new Promise(r => ff.stdin.once('drain', r)); }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
  if (port) { await p.evaluate(t => window.escena(t), +seg); await p.screenshot({ path: port, type: 'jpeg', quality: 92 }); }
  await b.close(); console.log(out, d.toFixed(2) + ' s');
})();
