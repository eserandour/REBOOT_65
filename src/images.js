// images.js — REBOOT 65
// Réduit une image 320 × 200 (RVBA) à 256 couleurs : les 16 couleurs de
// base sont gardées, 240 couleurs sont choisies par coupe médiane, puis chaque pixel prend la couleur la plus proche, avec ou sans
// tramage de Floyd-Steinberg. © 2026 ENTROPIE, licence MIT.

(function (root) {
'use strict';

function couleursPalette(rgba, n) {
  const N = rgba.length >> 2;
  // échantillon de pixels (tous, l'image est petite)
  const px = new Uint8Array(N * 3);
  for (let i = 0; i < N; i++) { px[i*3] = rgba[i*4]; px[i*3+1] = rgba[i*4+1]; px[i*3+2] = rgba[i*4+2]; }
  let boites = [Array.from({length: N}, (_, i) => i)];
  const etendue = (b) => {
    let mn = [255,255,255], mx = [0,0,0];
    for (const i of b) for (let k = 0; k < 3; k++) { const v = px[i*3+k]; if (v < mn[k]) mn[k] = v; if (v > mx[k]) mx[k] = v; }
    const d = [mx[0]-mn[0], mx[1]-mn[1], mx[2]-mn[2]];
    const k = d[0] >= d[1] && d[0] >= d[2] ? 0 : (d[1] >= d[2] ? 1 : 2);
    return {k, d: d[k]};
  };
  while (boites.length < n) {
    // couper la boîte la plus « grande » (étendue × nombre de pixels)
    let meilleure = -1, score = 0, axe = 0;
    for (let j = 0; j < boites.length; j++) {
      if (boites[j].length < 2) continue;
      const e = etendue(boites[j]);
      const sc = e.d * Math.sqrt(boites[j].length);
      if (sc > score) { score = sc; meilleure = j; axe = e.k; }
    }
    if (meilleure < 0 || score === 0) break;
    const b = boites[meilleure];
    b.sort((x, y) => px[x*3+axe] - px[y*3+axe]);
    const m = b.length >> 1;
    boites.splice(meilleure, 1, b.slice(0, m), b.slice(m));
  }
  const pal = new Uint8Array(n * 3);
  boites.forEach((b, j) => {
    let r = 0, g = 0, bl = 0;
    for (const i of b) { r += px[i*3]; g += px[i*3+1]; bl += px[i*3+2]; }
    pal[j*3] = Math.round(r / b.length); pal[j*3+1] = Math.round(g / b.length); pal[j*3+2] = Math.round(bl / b.length);
  });
  return {pal, nb: boites.length};
}

// base : 16 couleurs (48 octets) gardées en tête de palette, pour que le
// texte et le dessin (COLOR 1, PSET…) gardent leurs couleurs habituelles.
function convertir(rgba, tramage, base) {
  const W = 320, H = 200;
  const r0 = couleursPalette(rgba, base ? 240 : 256);
  const nb = r0.nb + (base ? 16 : 0);
  const pal = new Uint8Array(768);
  if (base) { pal.set(base.subarray(0, 48)); pal.set(r0.pal.subarray(0, r0.nb * 3), 48); }
  else pal.set(r0.pal.subarray(0, r0.nb * 3));
  const cache = new Map();
  const proche = (r, g, b) => {
    const cle = (r >> 2) << 12 | (g >> 2) << 6 | (b >> 2);
    let c = cache.get(cle);
    if (c !== undefined) return c;
    let best = 0, bd = 1e9;
    for (let j = 0; j < nb; j++) {
      const dr = r - pal[j*3], dg = g - pal[j*3+1], db = b - pal[j*3+2];
      const d = dr*dr*3 + dg*dg*4 + db*db*2;
      if (d < bd) { bd = d; best = j; }
    }
    cache.set(cle, best);
    return best;
  };
  const pixels = new Uint8Array(W * H);
  if (!tramage) {
    for (let i = 0; i < W * H; i++) pixels[i] = proche(rgba[i*4], rgba[i*4+1], rgba[i*4+2]);
  } else {
    const e = new Float32Array(W * H * 3);
    for (let i = 0; i < W * H; i++) { e[i*3] = rgba[i*4]; e[i*3+1] = rgba[i*4+1]; e[i*3+2] = rgba[i*4+2]; }
    const lim = v => v < 0 ? 0 : v > 255 ? 255 : v;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const r = lim(e[i*3]), g = lim(e[i*3+1]), b = lim(e[i*3+2]);
      const c = proche(Math.round(r), Math.round(g), Math.round(b));
      pixels[i] = c;
      const er = r - pal[c*3], eg = g - pal[c*3+1], eb = b - pal[c*3+2];
      const pousser = (xx, yy, f) => {
        if (xx < 0 || xx >= W || yy >= H) return;
        const k = (yy * W + xx) * 3; e[k] += er * f; e[k+1] += eg * f; e[k+2] += eb * f;
      };
      pousser(x + 1, y, 7 / 16); pousser(x - 1, y + 1, 3 / 16); pousser(x, y + 1, 5 / 16); pousser(x + 1, y + 1, 1 / 16);
    }
  }
  return {palette: pal, pixels};
}

const api = {convertir, TAILLE: 64768, ECART: 65536, NB: 32};
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else root.Images = api;
})(typeof window !== 'undefined' ? window : this);
