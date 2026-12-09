// ui/affichage.js — REBOOT 65 (lecteur) : l'écran de la machine dans la page.
// L'image de 320 × 200 (16/10, pixels carrés, comme sur un écran plat
// d'aujourd'hui) est agrandie 6 fois (1920 × 1200), puis mise à la taille
// de la fenêtre : toutes les lignes de pixels gardent la même épaisseur.
// © 2026 ENTROPIE, licence MIT.
(function () {
'use strict';
const U = window.R65UI, m = U.m, ecran = U.ecran, bus = U.bus;
const {L, H, PAGE, COLS} = window.Reboot65;

const ctx = ecran.getContext('2d');
const tampon = document.createElement('canvas'); tampon.width = L; tampon.height = H;
const ctxT = tampon.getContext('2d');
const image = ctxT.createImageData(L, H);
const pixels = new Uint32Array(image.data.buffer);
const pal32 = new Uint32Array(256);

// L'image est prise au début de chaque image de la machine (50 par seconde),
// comme le ferait un vrai écran au retour de trame : on ne montre jamais un
// dessin à moitié fait, et chaque image de la machine compte une fois.
const vue = {img: new Uint8Array(PAGE), pal: new Uint8Array(768), n: 0};
m.surImage = () => {
  vue.img.set(m.imageAffichee()); vue.pal.set(m.palette); vue.n++;
  bus.emit('machine:image', vue);
};
// convertit une image (numéros de couleur + palette) en pixels, avec le curseur
function rendre(img, pal, dest, curseur) {
  for (let i = 0; i < 256; i++) pal32[i] = 0xFF000000 | (pal[i*3+2] << 16) | (pal[i*3+1] << 8) | pal[i*3];
  for (let i = 0; i < PAGE; i++) dest[i] = pal32[img[i]];
  const con = m.con;
  if (curseur && !m.volet.actif && (con.edition || con.curseurVisible) && (Math.floor(performance.now() / 400) & 1) === 0 && m.pageVue === m.pageDessin) {
    const k = con.row * COLS + con.col, code = con.ch[k];
    const f = pal32[con.bg[k]], b = pal32[con.fg[k]];
    for (let y = 0; y < 10; y++) {
      const bits = m.police[code * 10 + y];
      const o = (con.row * 10 + y) * L + con.col * 8;
      for (let x = 0; x < 8; x++) dest[o + x] = (bits & (0x80 >> x)) ? f : b;
    }
  }
}
function dessiner() {
  rendre(vue.img, vue.pal, pixels, true);
  ctxT.putImageData(image, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(tampon, 0, 0, ecran.width, ecran.height);
}

Object.assign(U, {rendre, dessiner, vue});
})();
