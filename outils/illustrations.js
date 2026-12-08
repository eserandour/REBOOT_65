// illustrations.js — REBOOT 65 : produit les images du manuel (doc/images)
// en faisant tourner la machine sans navigateur. Usage : node outils/illustrations.js
const fs = require('fs'), path = require('path');
const {demarrer} = require('./tester.js');
const png = require('./png.js');
const Images = require('../src/images.js');
const {palettePrincipale} = require('../src/machine.js');
const ici = path.join(__dirname, '..');
function enregistrer(m, nom) {
  const S = 2, p = m.palette, pg = m.pageVue * 76800;
  fs.writeFileSync(path.join(ici, 'doc/images', nom + '.png'), png.write(320 * S, 240 * S, (x, y) => {
    const v = m.vram[pg + Math.floor(y / S) * 320 + Math.floor(x / S)]; return [p[v*3], p[v*3+1], p[v*3+2]];
  }));
}
const lire = f => fs.readFileSync(path.join(ici, 'exemples', f), 'utf8');
let m = demarrer(); enregistrer(m, 'demarrage');
m = demarrer(); m.taper('10 print "Bonjour, ÉLÈVE !"\n20 goto 10\nrun\n', 0.3); m.appuyerStop(); m.attendre(0.2); enregistrer(m, 'bonjour');
m = demarrer(); m.taper(lire('rosace.bas') + 'run\n', 3); enregistrer(m, 'rosace');
m = demarrer(); m.taper(lire('palette.bas') + 'run\n', 2); enregistrer(m, 'palette');
// image de synthèse pour SHOW (pas de photo : un dégradé et des disques)
m = demarrer();
const W = 320, H = 240, a = new Uint8Array(W * H * 4);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = (y * W + x) * 4;
  let r = 40 + y * 0.8, g = 60 + x * 0.3, b = 180 - y * 0.5;
  for (let k = 0; k < 6; k++) { const cx = 40 + k * 50, cy = 90 + k * 12, d = Math.hypot(x - cx, y - cy);
    if (d < 34) { const t = 1 - d / 34; r = 255 * t + r * (1 - t); g = (200 - k * 25) * t + g * (1 - t); b = (60 + k * 30) * t + b * (1 - t); } }
  a[i] = Math.min(255, r); a[i+1] = Math.min(255, g); a[i+2] = Math.max(0, b); a[i+3] = 255;
}
const r = Images.convertir(a, true, palettePrincipale());
m.xram.set(r.palette, 0); m.xram.set(r.pixels, 768);
m.taper('10 show 0:color 1,0,1\n20 locate 2,21:print "Un texte posé sur l\'image"\n30 goto 30\nrun\n', 0.6);
m.appuyerStop(); m.attendre(0.1);
// enlever « BREAK » de l'image : on ré-affiche puis on enregistre avant l'arrêt
m = demarrer(); m.xram.set(r.palette, 0); m.xram.set(r.pixels, 768);
m.taper('10 show 0:color 1,0,1\n20 locate 2,21:print "Un texte posé sur l\'image"\n30 goto 30\nrun\n', 0.6);
enregistrer(m, 'image');
console.log('images du manuel écrites dans doc/images');
