/*
  Fabrique la vidéo de fin (theme/video/fin.mp4) à partir des images et de la musique du thème :
  un épilogue d'environ 32 secondes, en 1280 × 720, sur la musique de fond.

  Usage :  node outils/generer-video-fin.js
  Nécessite Playwright (npm install) et ffmpeg.
  Pour utiliser ta propre vidéo à la place, remplace simplement theme/video/fin.mp4.
*/
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path');
const R = process.env.RACINE || path.join(__dirname, '..'), W = 1280, H = 720, FPS = 24, DUREE = 32;
const img = f => 'file://' + path.join(R, f);
const lora = ['/usr/share/fonts/truetype/google-fonts/Lora-Italic-Variable.ttf', '/usr/share/fonts/truetype/google-fonts/Lora-Variable.ttf'].map(f => fs.existsSync(f) ? 'file://' + f : null);

// Les scènes : [début, fin] en secondes. Les textes reprennent l'épilogue de l'histoire.
const SCENES = [
  { de: 0, a: 6, fond: 'theme/decors/escalier.png', pos: 'center 88%', zoom: [1.0, 1.1], ox: [0, 1.5], droite: true, haut: true, sur: 'Épilogue', titre: 'Dimanche soir, escalier C.', txt: 'Khao Niao mange dans sa gamelle bleue. Personne ne se cache plus.' },
  { de: 5.4, a: 12, fond: 'theme/decors/escalier-orage.png', flou: true, duo: ['theme/personnages/kinnat/emu.png', 'theme/personnages/rayn/rire.png'], titre: 'Kinnat & Rayn', txt: 'Treize billets de train de nuit pour Chiang Mai. Un vendredi sur deux.' },
  { de: 11.4, a: 16.6, fond: 'theme/illustrations/chaton.jpg', flou: true, photo: 'theme/illustrations/chaton.jpg', titre: 'Khao Niao', txt: '600 grammes. Dérogation au règlement obtenue.' },
  { de: 16, a: 21.2, fond: 'theme/illustrations/carnet-ayaan.jpg', pos: 'center 30%', zoom: [1.0, 1.08], ox: [0, 1], droite: true, fort: true, titre: 'Pari gagné', txt: 'Ayaan encaisse ses 500 bahts.' },
  { de: 20.6, a: 26, fond: 'theme/decors/cuisine.png', zoom: [1.0, 1.18], ox: [0, -8], postit: 'Avertissement n°&nbsp;8&nbsp;:<br>Recommence.' },
  { de: 25.4, a: DUREE, fond: 'assets/love-escape.jpg', zoom: [1.14, 1.0], ox: [0, 0], fin: true }
];

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
${lora[0] ? `@font-face{font-family:LoraI;src:url(${lora[0]});font-style:italic}` : ''}
${lora[1] ? `@font-face{font-family:LoraR;src:url(${lora[1]})}` : ''}
*{box-sizing:border-box;margin:0}html,body{width:${W}px;height:${H}px;overflow:hidden;background:#1a0f1c}
.sc{position:absolute;inset:0;opacity:0;overflow:hidden}
.bg{position:absolute;inset:-4%;background-size:cover;background-position:center;will-change:transform}
.bg.flou{filter:blur(18px) brightness(.55) saturate(1.2);inset:-8%}
.voile{position:absolute;inset:0;background:linear-gradient(180deg,rgba(26,10,30,0) 45%,rgba(26,10,30,.78))}
.voile.fort{background:linear-gradient(180deg,rgba(26,10,30,0) 30%,rgba(26,10,30,.92) 85%)}
.txt.haut{top:52px;bottom:auto}.voile.haut{background:linear-gradient(0deg,rgba(26,10,30,0) 45%,rgba(26,10,30,.75))}
.txt.droite{text-align:right}.txt.droite .p{margin-left:auto}
.txt{position:absolute;left:72px;right:72px;bottom:56px;color:#fff;text-shadow:0 2px 14px rgba(0,0,0,.5)}
.sur{font:600 20px Inter,sans-serif;letter-spacing:.18em;text-transform:uppercase;color:#f8a8c6;margin-bottom:6px}
.titre{font:italic 600 58px LoraI,Lora,Georgia,serif;line-height:1.1}
.p{font:500 24px Inter,sans-serif;margin-top:10px;max-width:46ch;line-height:1.4;color:#fbe9f2}
.perso{position:absolute;bottom:0;height:96%}
.photo{position:absolute;left:50%;top:7%;height:66%;border:10px solid #fff;border-bottom-width:40px;box-shadow:0 20px 50px rgba(0,0,0,.5);transform-origin:50% 60%}
.postit{position:absolute;left:50%;top:50%;width:640px;padding:46px 40px;background:#ffe27a;color:#4a3240;font:italic 600 50px/1.2 LoraI,Lora,Georgia,serif;text-align:center;box-shadow:6px 14px 30px rgba(0,0,0,.35)}
.fin{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;color:#fff;text-align:center;background:radial-gradient(ellipse at center,rgba(26,10,30,.35),rgba(26,10,30,.8))}
.fin b{font:italic 600 150px/1 LoraI,Lora,Georgia,serif;text-shadow:0 6px 30px rgba(236,95,151,.6)}
.fin span{font:500 28px Inter,sans-serif;color:#fbe9f2}
.fin i{font:600 18px Inter,sans-serif;font-style:normal;letter-spacing:.2em;text-transform:uppercase;color:#f8a8c6;margin-top:18px}
#noir{position:absolute;inset:0;background:#000;opacity:0}
</style></head><body>
${SCENES.map((s, k) => `<div class="sc" id="s${k}"><div class="bg${s.flou ? ' flou' : ''}" style="background-image:url('${img(s.fond)}');background-position:${s.pos || 'center'}"></div>
${s.duo ? `<img class="perso g" src="${img(s.duo[0])}"><img class="perso d" src="${img(s.duo[1])}">` : ''}
${s.photo ? `<img class="photo" src="${img(s.photo)}">` : ''}
${s.postit ? `<div class="postit">${s.postit}</div>` : ''}
${s.fin ? `<div class="fin"><b>Fin</b><span>Merci d’avoir mené l’enquête, détective.</span><i>Heartlock · L’affaire de l’escalier C</i></div>` : `<div class="voile${s.fort ? ' fort' : ''}${s.haut ? ' haut' : ''}"></div>`}
${s.titre ? `<div class="txt${s.droite ? ' droite' : ''}${s.haut ? ' haut' : ''}">${s.sur ? `<div class="sur">${s.sur}</div>` : ''}<div class="titre">${s.titre}</div>${s.txt ? `<div class="p">${s.txt}</div>` : ''}</div>` : ''}
</div>`).join('')}<div id="noir"></div>
<script>
const S=${JSON.stringify(SCENES)};
const lisse=x=>x<=0?0:x>=1?1:x*x*(3-2*x), mix=(a,b,x)=>a+(b-a)*x;
function rendu(t){S.forEach((s,k)=>{const e=document.getElementById('s'+k);
  const op=Math.min(lisse((t-s.de)/0.7), k===S.length-1?1:lisse((s.a-t)/0.7));e.style.opacity=op;if(op<=0)return;
  const u=(t-s.de)/(s.a-s.de);const bg=e.querySelector('.bg');
  const z=s.zoom?mix(s.zoom[0],s.zoom[1],u):1.05+u*.05, ox=s.ox?mix(s.ox[0],s.ox[1],u):0;
  bg.style.transform='scale('+z+') translateX('+ox+'%)';
  const tx=e.querySelector('.txt');if(tx){const a=lisse((t-s.de-0.6)/0.9);tx.style.opacity=a;tx.style.transform='translateY('+(1-a)*18+'px)'}
  const g=e.querySelector('.perso.g'),d=e.querySelector('.perso.d');
  if(g){const a=lisse((t-s.de)/2.4);g.style.left=mix(-6,16,a)+'%';d.style.right=mix(-6,16,a)+'%';g.style.opacity=d.style.opacity=a}
  const ph=e.querySelector('.photo');if(ph){const a=lisse((t-s.de-.2)/1.2);ph.style.transform='translateX(-50%) rotate('+mix(-9,-3,a)+'deg) scale('+mix(.8,1,a)+')';ph.style.opacity=a}
  const pi=e.querySelector('.postit');if(pi){const a=lisse((t-s.de-1.4)/0.6);pi.style.transform='translate(-50%,-50%) rotate(-4deg) scale('+mix(1.6,1,a)+')';pi.style.opacity=a}
  const fi=e.querySelector('.fin');if(fi){const a=lisse((t-s.de-0.8)/1.4);fi.style.opacity=a}
 });document.getElementById('noir').style.opacity=lisse((t-(${DUREE}-1.6))/1.5)}
</script></body></html>`;

(async () => {
  const tmp = path.join(R, 'outils', '.video-fin.html'); fs.writeFileSync(tmp, html);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: W, height: H } });
  await p.goto('file://' + tmp); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
  const sortie = path.join(R, 'theme', 'video', 'fin.mp4');
  const musique = path.join(R, 'theme', 'musique', 'fond.mp3');
  const args = ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-'];
  if (fs.existsSync(musique)) args.push('-stream_loop', '-1', '-i', musique, '-af', `afade=t=in:d=1.2,afade=t=out:st=${DUREE - 2.5}:d=2.5`, '-c:a', 'aac', '-b:a', '128k');
  args.push('-t', String(DUREE), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', sortie);
  const ff = spawn('ffmpeg', args, { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < DUREE * FPS; i++) {
    await p.evaluate(t => rendu(t), i / FPS);
    const buf = await p.screenshot({ type: 'jpeg', quality: 90 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close(); fs.unlinkSync(tmp);
  console.log('Vidéo écrite : theme/video/fin.mp4 (' + (fs.statSync(sortie).size / 1024 / 1024).toFixed(1) + ' Mo)');
})();
