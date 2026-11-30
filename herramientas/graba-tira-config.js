// Graba Tira y afloja de principio a fin para un reel: se ve la ventana de ajustes (se elige curso, dificultad y
// "Por equipos" con un dedo que toca la pantalla), la cuenta atrás, los dos equipos contestando y la cuerda
// arrastrando al otro equipo hasta que uno gana. Guarda los momentos clave en tira-config.json para montar.
// Necesita la web servida en http://127.0.0.1:8766/ (solo lectura). Uso: node herramientas/graba-tira-config.js
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, recordVideo: { dir: __dirname + '/vid', size: { width: 1280, height: 800 } } });
  const t0 = Date.now(); const ev = {}; const marca = k => { ev[k] = (Date.now() - t0) / 1000; };
  await ctx.route('**/api/**', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"ilimitado":true,"logueado":false}' }));
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  await ctx.addInitScript(() => { localStorage.setItem('aej-lang', 'es'); localStorage.setItem('aej-curso', '2'); localStorage.removeItem('aej-miclase'); localStorage.removeItem('aej-comp'); });
  const p = await ctx.newPage();
  await p.goto('http://127.0.0.1:8766/juegos/tira-y-afloja.html'); await p.waitForTimeout(1500);
  // Dedo: un círculo que se mueve hasta cada botón y hace una onda al tocar. Se oculta el aviso de acceso.
  await p.addStyleTag({ content: `
    #dedo{position:fixed;left:0;top:0;width:58px;height:58px;margin:-29px 0 0 -29px;border-radius:50%;background:rgba(255,255,255,.55);border:4px solid rgba(29,43,58,.85);box-shadow:0 6px 18px rgba(0,0,0,.3);z-index:99999;pointer-events:none;transition:left .45s cubic-bezier(.3,.7,.3,1),top .45s cubic-bezier(.3,.7,.3,1),opacity .3s;opacity:0}
    #dedo.toca{transform:scale(.78);transition:left .45s cubic-bezier(.3,.7,.3,1),top .45s cubic-bezier(.3,.7,.3,1),transform .12s}
    .onda{position:fixed;width:58px;height:58px;margin:-29px 0 0 -29px;border-radius:50%;border:5px solid #FFD23F;z-index:99998;pointer-events:none;animation:onda .5s ease-out forwards}
    @keyframes onda{from{transform:scale(.6);opacity:1}to{transform:scale(2.2);opacity:0}}
    .cm-ok, .cm-acceso{display:none!important}` });
  await p.evaluate(() => { const d = document.createElement('div'); d.id = 'dedo'; document.body.appendChild(d);
    [...document.querySelectorAll('#setupSheet *')].filter(e => /Acceso ilimitado/.test(e.textContent) && e.children.length === 0).forEach(e => e.parentElement.style.display = 'none'); });
  const toca = async (sel, espera = 380) => {
    const bx = await p.$eval(sel, e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    await p.evaluate(([x, y]) => { const d = document.getElementById('dedo'); d.style.opacity = 1; d.style.left = x + 'px'; d.style.top = y + 'px'; }, bx);
    await p.waitForTimeout(500);
    await p.evaluate(([x, y]) => { const d = document.getElementById('dedo'); d.classList.add('toca'); const o = document.createElement('div'); o.className = 'onda'; o.style.left = x + 'px'; o.style.top = y + 'px'; document.body.appendChild(o); setTimeout(() => { o.remove(); d.classList.remove('toca'); }, 500); }, bx);
    await p.click(sel); await p.waitForTimeout(espera);
  };
  const boton = txt => `#setupSheet button:text-is("${txt}")`;
  // Tirones para ganar = 5 (fuera de plano: se recorta al montar)
  await p.click('.cm-masbtn'); await p.waitForTimeout(300); await p.click(boton('5')); await p.click('.cm-masbtn'); await p.waitForTimeout(500);
  await p.evaluate(() => { const s = document.getElementById('setupSheet'); if (s) s.scrollTop = 0; });
  marca('ajustes'); await p.waitForTimeout(900);
  await toca(boton('3º')); marca('curso');
  await toca(boton('Media')); marca('dificultad');
  await toca(boton('Por equipos')); marca('equipos');
  await p.evaluate(() => { window.__R = {}; const C = window.Curriculo, o = C.pregunta; C.pregunta = function () { const q = o.apply(this, arguments); window.__R[q.t + (q.ya ? '' : ' = ?')] = q.a; return q; }; });
  await toca('#btnStart', 50); marca('empezar');
  await p.evaluate(() => { const d = document.getElementById('dedo'); d.style.opacity = 0; });
  await p.waitForFunction(() => { const c = document.getElementById('count'); return c && getComputedStyle(c).display === 'none'; }, null, { timeout: 8000 }); marca('ya');
  await p.waitForTimeout(300);
  // Azul contesta bien casi siempre; Naranja acierta una y falla otra, para que la cuerda vaya y venga y gane Azul
  const turnos = [0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0]; let k = 0; ev.aciertos = [];
  while (k < 40) {
    if (await p.evaluate(() => !!document.querySelector('#end.show'))) break;
    const i = turnos[k % turnos.length], id = i ? '#padB' : '#padA'; k++;
    const q = await p.$eval(id + ' .qt', e => e.textContent);
    let a = await p.evaluate(q => window.__R[q], q);
    if (a === undefined) { await p.waitForTimeout(150); continue; }
    if (i === 1 && k === 5) a = a + 1; // Naranja falla la segunda
    for (const d of String(a)) { await p.click(id + ' .key[data-k="' + d + '"]', { timeout: 2000 }).catch(() => {}); await p.waitForTimeout(55); }
    await p.click(id + ' .key[data-k="ok"]', { timeout: 2000 }).catch(() => {});
    ev.aciertos.push([(Date.now() - t0) / 1000, i ? 'naranja' : 'azul']);
    await p.waitForTimeout(170 + Math.random() * 90);
  }
  marca('gana');
  await p.waitForTimeout(4500); marca('fin');
  const v = p.video(); await ctx.close(); const path = await v.path();
  fs.writeFileSync(__dirname + '/tira-config.json', JSON.stringify({ video: path, ...ev }, null, 1));
  console.log(JSON.stringify({ video: path, ...ev })); await b.close();
})();
