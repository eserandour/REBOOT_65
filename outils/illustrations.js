// illustrations.js — REBOOT 65 : produit les images du manuel (doc/images)
// en faisant tourner la machine sans navigateur. Usage : node outils/illustrations.js
const fs = require('fs'), path = require('path');
const {demarrer} = require('./tester.js');
const png = require('./png.js');
const Images = require('../src/images.js');
const {palettePrincipale} = require('../src/machine.js');
const ici = path.join(__dirname, '..');
function enregistrer(m, nom) {
  // image en 16/10 (640 × 400) : chaque pixel devient un carré de 2 × 2
  // (l'image affichée : pendant une transition, le mélange des deux pages)
  const p = m.palette, img = m.imageAffichee();
  const c = (X, Y, k) => p[img[Y * 320 + X] * 3 + k];
  fs.writeFileSync(path.join(ici, 'doc/images', nom + '.png'), png.write(640, 400, (x, y) => [0, 1, 2].map(k => c(x >> 1, y >> 1, k))));
}
const lire = f => fs.readFileSync(path.join(ici, 'exemples', f), 'utf8');
let m = demarrer(); enregistrer(m, 'demarrage');
m = demarrer(); m.taper('10 print "Bonjour, ÉLÈVE !"\n20 goto 10\nrun\n', 0.3); m.appuyerStop(); m.attendre(0.2); enregistrer(m, 'bonjour');
m = demarrer(); m.taper('10 cls 0\n20 for i=0 to 35\n30 a=i*3.14159/18\n40 circle 160+45*cos(a),100+45*sin(a),45,32+i*6\n50 next\nrun\n', 3); enregistrer(m, 'rosace');
m = demarrer(); m.taper(lire('cycle.bas') + 'run\n', 6); enregistrer(m, 'cycle');
m = demarrer(); m.taper(lire('primitives.bas') + 'run\n', 0.05); m.executer(8000000 * 27.5); enregistrer(m, 'primitives');
m = demarrer(); m.taper(lire('sprites.bas') + 'run\n', 0.05); m.executer(8000000 * 4); enregistrer(m, 'sprites');
m = demarrer(); m.taper(lire('police.bas') + 'run\n', 0.05); m.executer(8000000 * 29); enregistrer(m, 'police');
m = demarrer(); m.taper(lire('transitions.bas') + 'run\n', 0.05); m.executer(8000000 * 12); enregistrer(m, 'transitions');
m = demarrer(); m.taper('10 CLS 0\n20 FOR Y=0 TO 199:LINE 0,Y,319,Y,100+(Y AND 31):NEXT\n30 FOR C=0 TO 31:V=128+127*SIN((C+T)/5)\n40 PALETTE 100+C,V,V/2,255-V:NEXT\n50 WAIT VBL:T=T+1:GOTO 30\nrun\n', 2); enregistrer(m, 'palette');
// image de synthèse pour SHOW (pas de photo : un dégradé et des disques)
m = demarrer();
const W = 320, H = 200, a = new Uint8Array(W * H * 4);
for (let yp = 0; yp < H; yp++) for (let x = 0; x < W; x++) {
  const i = (yp * W + x) * 4, y = yp;
  let r = 40 + y * 0.8, g = 60 + x * 0.3, b = 180 - y * 0.5;
  for (let k = 0; k < 6; k++) { const cx = 40 + k * 50, cy = 90 + k * 12, d = Math.hypot(x - cx, y - cy);
    if (d < 34) { const t = 1 - d / 34; r = 255 * t + r * (1 - t); g = (200 - k * 25) * t + g * (1 - t); b = (60 + k * 30) * t + b * (1 - t); } }
  a[i] = Math.min(255, r); a[i+1] = Math.min(255, g); a[i+2] = Math.max(0, b); a[i+3] = 255;
}
const r = Images.convertir(a, true, palettePrincipale());
m.xram.set(r.palette, 0); m.xram.set(r.pixels, 768);
m.taper('10 show 0:color 1,0,1\n20 locate 2,17:print "Un texte posé sur l\'image"\n30 goto 30\nrun\n', 0.6);
m.appuyerStop(); m.attendre(0.1);
// enlever « BREAK » de l'image : on ré-affiche puis on enregistre avant l'arrêt
m = demarrer(); m.xram.set(r.palette, 0); m.xram.set(r.pixels, 768);
m.taper('10 show 0:color 1,0,1\n20 locate 2,17:print "Un texte posé sur l\'image"\n30 goto 30\nrun\n', 0.6);
enregistrer(m, 'image');
console.log('images du manuel écrites dans doc/images');
