// machine.js — REBOOT 65
// La machine : mémoire, circuits d'entrée-sortie, console, clavier, stockage.
// Fonctionne dans le navigateur et avec Node (tests). © 2026 ENTROPIE, licence MIT.
//
// Carte mémoire
//   $0000-$7FFF  mémoire vive (32 Ko)
//   $8000-$9FFF  fenêtre sur la mémoire étendue (2 Mo, 256 banques de 8 Ko) — registre $FE00
//   $A000-$BFFF  fenêtre sur la mémoire vidéo (256 Ko, 32 tranches de 8 Ko)  — registre $FE01
//   $C000-$FDFF  ROM : BASIC puis KERNAL
//   $FE00-$FEFF  registres des circuits
//   $FF00-$FFFF  ROM : table de sauts du KERNAL et vecteurs
//
// Registres (voir doc/registres.md)

(function (root) {
'use strict';

const CPU = (typeof module !== 'undefined' && module.exports) ? require('./cpu65c02.js').CPU65C02 : root.CPU65C02;

const FREQ = 8000000;              // 8 MHz
const IMAGES_PAR_S = 50;
const CYCLES_IMAGE = FREQ / IMAGES_PAR_S;
const CYCLES_JIFFY = FREQ / 60;    // horloge TI à 60 Hz, comme sur les Commodore
const L = 320, H = 200, PAGE = L * H;      // 64 000 octets par image
const ECART_PAGE = 0x10000;                 // page n à l'adresse n × 64 Ko de la mémoire vidéo
const COLS = 40, ROWS = 20, CW = 8, CH = 10;

// Palette de départ : 16 couleurs dans l'ordre du C64, 16 gris, cube 6×6×6, 8 gris
function palettePrincipale() {
  const p = new Uint8Array(256 * 3);
  const c64 = [0x000000,0xFFFFFF,0x880000,0xAAFFEE,0xCC44CC,0x00CC55,0x0000AA,0xEEEE77,
               0xDD8855,0x664400,0xFF7777,0x333333,0x777777,0xAAFF66,0x0088FF,0xBBBBBB];
  for (let i = 0; i < 16; i++) { p[i*3] = c64[i] >> 16; p[i*3+1] = (c64[i] >> 8) & 255; p[i*3+2] = c64[i] & 255; }
  for (let i = 0; i < 16; i++) { const g = Math.round(i * 255 / 15); p[(16+i)*3] = p[(16+i)*3+1] = p[(16+i)*3+2] = g; }
  const lv = [0, 51, 102, 153, 204, 255];
  for (let r = 0; r < 6; r++) for (let g = 0; g < 6; g++) for (let b = 0; b < 6; b++) {
    const i = 32 + r * 36 + g * 6 + b; p[i*3] = lv[r]; p[i*3+1] = lv[g]; p[i*3+2] = lv[b];
  }
  for (let i = 0; i < 8; i++) { const g = Math.round(16 + i * 223 / 7); p[(248+i)*3] = p[(248+i)*3+1] = p[(248+i)*3+2] = g; }
  return p;
}

// caractères de l'ISO-8859-15 qui diffèrent du Latin-1
const ISO15_INV = {0xA4:'€', 0xA6:'Š', 0xA8:'š', 0xB4:'Ž', 0xB8:'ž', 0xBC:'Œ', 0xBD:'œ', 0xBE:'Ÿ'};

// codes couleur du C64 (CHR$) -> numéro de couleur 0-15
const CODES_COULEUR = {144:0, 5:1, 28:2, 159:3, 156:4, 30:5, 31:6, 158:7, 129:8, 149:9, 150:10, 151:11, 152:12, 153:13, 154:14, 155:15};

function octet3(v, i, b) { const s = i * 8; return (v & ~(0xFF << s)) | (b << s); }
function octet2(v, i, b) { return octet3(v, i, b) & 0xFFFF; }

// ------------------------------------------------------------------ console
class Console {
  constructor(m) {
    this.m = m;
    this.ch = new Uint8Array(COLS * ROWS).fill(32);
    this.fg = new Uint8Array(COLS * ROWS);
    this.bg = new Uint8Array(COLS * ROWS);
    this.tr = new Uint8Array(COLS * ROWS);   // 1 = caractère sans fond (transparent)
    this.transparent = false;
    this.lien = new Uint8Array(ROWS);   // 1 = cette ligne prolonge la précédente
    this.col = 0; this.row = 0;
    this.encre = 14; this.fond = 6; this.inverse = false;
    this.curseurVisible = false;
    this.edition = false;       // saisie d'une ligne en cours
    this.ligne = [];            // ligne prête à être lue par le KERNAL
    this.pret = false;
    this.debutCol = 0; this.debutRow = 0;
    this.quotes = false;
  }
  page() { return (this.m.pageDessin & 3) * ECART_PAGE; }
  dessinerCase(c, r) {
    const i = r * COLS + c, code = this.ch[i], f = this.fg[i], b = this.bg[i];
    const vram = this.m.vram, font = this.m.police;
    let o = this.page() + r * CH * L + c * CW;
    if (this.tr[i]) {                      // sans fond : seuls les points de la lettre
      for (let y = 0; y < CH; y++, o += L) {
        const bits = font[code * CH + y];
        for (let x = 0; x < CW; x++) if (bits & (0x80 >> x)) vram[o + x] = f;
      }
      return;
    }
    for (let y = 0; y < CH; y++, o += L) {
      const bits = font[code * CH + y];
      for (let x = 0; x < CW; x++) vram[o + x] = (bits & (0x80 >> x)) ? f : b;
    }
  }
  poser(c, r, code) {
    const i = r * COLS + c;
    this.ch[i] = code;
    this.fg[i] = this.inverse ? this.fond : this.encre;
    this.bg[i] = this.inverse ? this.encre : this.fond;
    this.tr[i] = this.transparent && !this.inverse ? 1 : 0;
    this.dessinerCase(c, r);
  }
  effacer() {
    this.ch.fill(32); this.fg.fill(this.encre); this.bg.fill(this.fond); this.lien.fill(0); this.tr.fill(0);
    this.m.vram.fill(this.fond, this.page(), this.page() + PAGE);
    this.col = 0; this.row = 0;
  }
  defiler() {
    this.ch.copyWithin(0, COLS); this.fg.copyWithin(0, COLS); this.bg.copyWithin(0, COLS); this.tr.copyWithin(0, COLS);
    const n = (ROWS - 1) * COLS;
    this.ch.fill(32, n); this.fg.fill(this.encre, n); this.bg.fill(this.fond, n); this.tr.fill(0, n);
    this.lien.copyWithin(0, 1); this.lien[ROWS - 1] = 0;
    const p = this.page(), v = this.m.vram;
    v.copyWithin(p, p + CH * L, p + ROWS * CH * L);
    v.fill(this.fond, p + (ROWS - 1) * CH * L, p + ROWS * CH * L);
    if (this.debutRow > 0) this.debutRow--;
  }
  ligneSuivante(lier) {
    const etaitSuite = this.lien[this.row];
    this.row++;
    if (this.row >= ROWS) { this.defiler(); this.row = ROWS - 1; }
    this.lien[this.row] = (lier && !etaitSuite) ? 1 : 0;
    if (!lier) this.lien[this.row] = 0;
  }
  avancer() {
    this.col++;
    if (this.col >= COLS) { this.col = 0; this.ligneSuivante(true); }
  }
  // début et longueur de la ligne logique qui contient la rangée r
  ligneLogique(r) {
    let r0 = r; if (this.lien[r0] && r0 > 0) r0--;
    let n = 1; if (r0 + 1 < ROWS && this.lien[r0 + 1]) n = 2;
    return [r0, n];
  }
  supprimer() {    // DEL : efface le caractère à gauche et ramène la fin de ligne
    const [r0, n] = this.ligneLogique(this.row);
    let pos = (this.row - r0) * COLS + this.col;
    if (pos === 0) return;
    pos--;
    const fin = n * COLS;
    for (let k = pos; k < fin - 1; k++) this.copierCase(r0, k + 1, k);
    this.viderCase(r0, fin - 1);
    this.col--; if (this.col < 0) { this.col = COLS - 1; this.row--; }
  }
  inserer() {     // INST : ouvre une case à la position du curseur
    const [r0, n] = this.ligneLogique(this.row);
    const pos = (this.row - r0) * COLS + this.col;
    const fin = n * COLS;
    if (this.ch[r0 * COLS + fin - 1] !== 32) {
      if (n === 1 && r0 + 1 < ROWS + 1) {     // allonger la ligne logique
        if (r0 === ROWS - 1) { this.defiler(); this.row--; return this.inserer(); }
        this.insererRangee(r0 + 1); this.lien[r0 + 1] = 1;
        return this.inserer();
      }
      return;
    }
    for (let k = fin - 1; k > pos; k--) this.copierCase(r0, k - 1, k);
    this.viderCase(r0, pos);
  }
  insererRangee(r) {
    const s = r * COLS;
    this.ch.copyWithin(s + COLS, s, (ROWS - 1) * COLS); this.fg.copyWithin(s + COLS, s, (ROWS - 1) * COLS); this.bg.copyWithin(s + COLS, s, (ROWS - 1) * COLS); this.tr.copyWithin(s + COLS, s, (ROWS - 1) * COLS);
    this.lien.copyWithin(r + 1, r, ROWS - 1);
    this.ch.fill(32, s, s + COLS); this.fg.fill(this.encre, s, s + COLS); this.bg.fill(this.fond, s, s + COLS); this.tr.fill(0, s, s + COLS);
    for (let rr = r; rr < ROWS; rr++) for (let c = 0; c < COLS; c++) this.dessinerCase(c, rr);
  }
  copierCase(r0, de, vers) {
    const a = r0 * COLS + de, b = r0 * COLS + vers;
    this.ch[b] = this.ch[a]; this.fg[b] = this.fg[a]; this.bg[b] = this.bg[a]; this.tr[b] = 0;
    this.dessinerCase(vers % COLS, r0 + Math.floor(vers / COLS));
  }
  viderCase(r0, k) {
    const b = r0 * COLS + k;
    this.ch[b] = 32; this.fg[b] = this.encre; this.bg[b] = this.fond; this.tr[b] = 0;
    this.dessinerCase(k % COLS, r0 + Math.floor(k / COLS));
  }
  // sortie d'un caractère (CHROUT)
  ecrire(c) {
    if (c === 13 || c === 141) { this.col = 0; this.inverse = false; this.quotes = false; this.ligneSuivante(false); return; }
    if (c === 10) return;
    if (c === 7) { this.m.son.bip(); return; }
    if (c === 147) { this.effacer(); return; }
    if (c === 19) { this.col = 0; this.row = 0; return; }
    if (c === 17) { this.ligneSuivante(this.lien[this.row + 1] === 1 && this.row + 1 < ROWS); return; }
    if (c === 145) { if (this.row > 0) this.row--; return; }
    if (c === 29) { this.avancer(); return; }
    if (c === 157) { if (this.col > 0) this.col--; else if (this.row > 0) { this.row--; this.col = COLS - 1; } return; }
    if (c === 20) { this.supprimer(); return; }
    if (c === 148) { this.inserer(); return; }
    if (c === 18) { this.inverse = true; return; }
    if (c === 146) { this.inverse = false; return; }
    if (CODES_COULEUR[c] !== undefined) { this.encre = CODES_COULEUR[c]; return; }
    if (c < 32 || (c >= 128 && c < 160)) return;
    this.poser(this.col, this.row, c);
    this.avancer();
  }
  // ---- saisie d'une ligne (éditeur plein écran)
  commencerSaisie() {
    this.edition = true; this.pret = false; this.ligne = [];
    this.debutCol = this.col; this.debutRow = this.row;
  }
  touche(k) {      // une touche pendant la saisie
    if (k === 13) { this.finirSaisie(); return; }
    if (k === 34) this.quotes = !this.quotes;
    // dans une chaîne entre guillemets, les codes de contrôle s'écrivent tels quels
    this.ecrireSaisie(k);
  }
  ecrireSaisie(k) {
    if (k === 20) { this.supprimer(); return; }
    if (k === 148) { this.inserer(); return; }
    if (k === 147 || k === 19 || k === 17 || k === 145 || k === 29 || k === 157) { this.ecrire(k); return; }
    if (k === 18 || k === 146 || CODES_COULEUR[k] !== undefined) { this.ecrire(k); return; }
    if (k < 32 || (k >= 128 && k < 160)) return;
    this.poser(this.col, this.row, k);
    this.avancer();
  }
  finirSaisie() {
    const [r0, n] = this.ligneLogique(this.row);
    let debut = 0;
    if (this.debutRow >= r0 && this.debutRow < r0 + n) debut = (this.debutRow - r0) * COLS + this.debutCol;
    const codes = [];
    for (let k = debut; k < n * COLS; k++) codes.push(this.ch[r0 * COLS + k]);
    while (codes.length && codes[codes.length - 1] === 32) codes.pop();
    this.ligne = codes.slice(0, 80);
    this.ligne.push(13);
    this.row = r0 + n - 1; this.col = 0;
    this.edition = false; this.pret = true; this.quotes = false;
  }
  lireSaisie() {
    if (!this.ligne.length) return 0;
    const c = this.ligne.shift();
    if (!this.ligne.length) this.pret = false;
    return c;
  }
}


// ------------------------------------------------------------------ son
// Circuit sonore : 8 voix ($FE60-$FE9F, 8 registres par voix) et
// 1 canal d'échantillons ($FEA0-$FEAA), volume général en $FEB0.
// Voix : +0/+1 fréquence en quarts de hertz (16 bits), +2 contrôle
// (bits 0-1 forme : 0 triangle, 1 dent de scie, 2 impulsion, 3 bruit ;
// bit 7 porte : 1 = note tenue, 0 = relâchement), +3 largeur d'impulsion,
// +4 attaque/déclin, +5 maintien/relâchement (4 bits chacun),
// +6 volume, +7 panoramique (0 gauche, 128 centre, 255 droite).
const T_ATT = [2,8,16,24,38,56,68,80,100,250,500,800,1000,3000,5000,8000];   // ms
const T_DEC = [6,24,48,72,114,168,204,240,300,750,1500,2400,3000,9000,15000,24000];

class Son {
  constructor(m) {
    this.m = m;
    this.r = new Uint8Array(0x60);       // registres $FE60-$FEBF
    this.v = [];
    for (let i = 0; i < 8; i++) this.v.push({phase: 0, env: 0, etat: 0, bruit: 0, pas: -1});
    this.ech = {pos: 0, actif: false};
    this.bipRestant = 0; this.bipPhase = 0;
    this.r[0x50] = 255;                   // volume général
  }
  lire(i) {
    if (i === 0x4A) return (this.r[0x4A] & 0xFE) | (this.ech.actif ? 1 : 0);
    return this.r[i];
  }
  ecrire(i, x) {
    if (i < 0x40) {
      const n = i >> 3, k = i & 7;
      if (k === 2) {
        const avant = this.r[i] & 0x80;
        if ((x & 0x80) && !avant) this.v[n].etat = 1;          // attaque
        if (!(x & 0x80) && avant) this.v[n].etat = 4;          // relâchement
      }
    } else if (i === 0x4A) {
      if (x & 1) { this.ech.pos = 0; this.ech.actif = true; } else this.ech.actif = false;
    }
    this.r[i] = x;
  }
  bip() { this.bipRestant = 0.12; }
  // remplit gauche[] et droite[] (n échantillons à « taux » Hz)
  generer(gauche, droite, n, taux) {
    const r = this.r, maitre = r[0x50] / 255;
    for (let j = 0; j < n; j++) { gauche[j] = 0; droite[j] = 0; }
    for (let k = 0; k < 8; k++) {
      const v = this.v[k], b = k * 8;
      if (v.etat === 0) continue;
      const f = (r[b] | (r[b + 1] << 8)) / 4, inc = f / taux;
      const forme = r[b + 2] & 3, larg = r[b + 3] / 256;
      const att = 1 / (T_ATT[r[b + 4] >> 4] / 1000 * taux);
      const dec = 1 / (T_DEC[r[b + 4] & 15] / 1000 * taux);
      const rel = 1 / (T_DEC[r[b + 5] & 15] / 1000 * taux);
      const maint = (r[b + 5] >> 4) / 15;
      const vol = r[b + 6] / 255 * 0.18;
      const pan = r[b + 7] / 255;
      const pg = Math.cos(pan * Math.PI / 2), pd = Math.sin(pan * Math.PI / 2);
      for (let j = 0; j < n; j++) {
        // enveloppe
        if (v.etat === 1) { v.env += att; if (v.env >= 1) { v.env = 1; v.etat = 2; } }
        else if (v.etat === 2) { v.env -= dec; if (v.env <= maint) { v.env = maint; v.etat = 3; } }
        else if (v.etat === 4) { v.env -= rel; if (v.env <= 0) { v.env = 0; v.etat = 0; } }
        // onde
        v.phase += inc; if (v.phase >= 1) v.phase -= Math.floor(v.phase);
        let o;
        if (forme === 0) o = 1 - 4 * Math.abs(v.phase - 0.5);
        else if (forme === 1) o = 2 * v.phase - 1;
        else if (forme === 2) o = v.phase < larg ? 1 : -1;
        else { const p = Math.floor(v.phase * 8); if (p !== v.pas) { v.pas = p; v.bruit = Math.random() * 2 - 1; } o = v.bruit; }
        const s = o * v.env * vol;
        gauche[j] += s * pg; droite[j] += s * pd;
        if (v.etat === 0) break;
      }
    }
    // échantillons (8 bits non signés en mémoire étendue)
    const e = this.ech;
    if (e.actif) {
      const deb = r[0x40] | (r[0x41] << 8) | (r[0x42] << 16);
      const lon = r[0x43] | (r[0x44] << 8) | (r[0x45] << 16);
      const inc = (r[0x46] | (r[0x47] << 8)) / taux;
      const vol = r[0x48] / 255 * 0.5, pan = r[0x49] / 255, boucle = r[0x4A] & 2;
      const pg = Math.cos(pan * Math.PI / 2), pd = Math.sin(pan * Math.PI / 2);
      const X = this.m.xram;
      for (let j = 0; j < n && e.actif; j++) {
        if (e.pos >= lon) { if (boucle && lon) e.pos -= lon; else { e.actif = false; break; } }
        const s = (X[(deb + Math.floor(e.pos)) & 0x1FFFFF] - 128) / 128 * vol;
        gauche[j] += s * pg; droite[j] += s * pd;
        e.pos += inc;
      }
    }
    // sonnerie de CHR$(7)
    if (this.bipRestant > 0) {
      for (let j = 0; j < n && this.bipRestant > 0; j++) {
        this.bipPhase += 880 / taux; const s = (this.bipPhase % 1 < 0.5 ? 0.08 : -0.08);
        gauche[j] += s; droite[j] += s; this.bipRestant -= 1 / taux;
      }
    }
    for (let j = 0; j < n; j++) {
      gauche[j] = Math.max(-1, Math.min(1, gauche[j] * maitre));
      droite[j] = Math.max(-1, Math.min(1, droite[j] * maitre));
    }
  }
}

// ------------------------------------------------------------------ état
// Sauvegarde de l'état complet de la machine : processeur, mémoires,
// circuits, console, son, fichiers ouverts. Format : « R65E », longueur
// de l'en-tête JSON sur 4 octets, en-tête JSON (UTF-8), puis la mémoire
// vive (32 Ko), la mémoire étendue (2 Mo) et la mémoire vidéo (256 Ko).
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function enBase64(o) {
  let t = '';
  for (let i = 0; i < o.length; i += 3) {
    const a = o[i], b = i + 1 < o.length ? o[i + 1] : 0, c = i + 2 < o.length ? o[i + 2] : 0;
    t += B64[a >> 2] + B64[((a & 3) << 4) | (b >> 4)] + (i + 1 < o.length ? B64[((b & 15) << 2) | (c >> 6)] : '=') + (i + 2 < o.length ? B64[c & 63] : '=');
  }
  return t;
}
function deBase64(t) {
  const n = t.replace(/=+$/, '').length, o = new Uint8Array(Math.floor(n * 3 / 4));
  let j = 0, acc = 0, bits = 0;
  for (let i = 0; i < n; i++) {
    acc = (acc << 6) | B64.indexOf(t[i]); bits += 6;
    if (bits >= 8) { bits -= 8; o[j++] = (acc >> bits) & 255; }
  }
  return o;
}
function versJSON(v, sauf) {
  if (v instanceof Uint8Array) return {$u8: enBase64(v)};
  if (v instanceof Map) return {$map: Array.from(v.entries()).map(([k, x]) => [k, versJSON(x)])};
  if (Array.isArray(v)) return v.map(x => versJSON(x));
  if (v && typeof v === 'object') {
    const o = {};
    for (const k of Object.keys(v)) if (!(sauf && sauf.includes(k)) && typeof v[k] !== 'function') o[k] = versJSON(v[k]);
    return o;
  }
  return v;
}
function deJSON(v) {
  if (Array.isArray(v)) return v.map(deJSON);
  if (v && typeof v === 'object') {
    if (v.$u8 !== undefined) return deBase64(v.$u8);
    if (v.$map) return new Map(v.$map.map(([k, x]) => [k, deJSON(x)]));
    const o = {};
    for (const k of Object.keys(v)) o[k] = deJSON(v[k]);
    return o;
  }
  return v;
}
const CHAMPS_MACHINE = ['banque', 'tranche', 'pageVue', 'pageDessin', 'irqEtat', 'irqMasque', 'vadr', 'palIndex', 'palComp',
  'touches', 'stop', 'nom', 'fichier', 'hasard', 'dma', 'blit', 'poly', 'txt', 'rampe', 'volet', 'souris', 'canaux', 'canal', 'etatCanal', 'prochainJiffy', 'prochaineImage', 'images', 'palette'];
const CHAMPS_CPU = ['a', 'x', 'y', 's', 'p', 'pc', 'cycles', 'irqLine', 'nmiPending', 'waiting', 'stopped'];
function signatureROM(rom) {
  let h = 0x811C9DC5;
  for (let i = 0; i < rom.length; i++) h = Math.imul(h ^ rom[i], 0x01000193) >>> 0;
  return h.toString(16);
}

// ------------------------------------------------------------------ machine
class Machine {
  constructor(rom, police) {
    this.ram = new Uint8Array(0x8000);
    this.xram = new Uint8Array(2 * 1024 * 1024);
    this.vram = new Uint8Array(256 * 1024);
    this.rom = new Uint8Array(0x10000);
    this.rom.set(rom.subarray ? rom : new Uint8Array(rom), 0x10000 - rom.length);
    this.police = police;
    this.palette = palettePrincipale();
    this.banque = 0; this.tranche = 0;
    this.pageVue = 0; this.pageDessin = 0;
    this.irqEtat = 0; this.irqMasque = 0;
    this.vadr = 0; this.palIndex = 0; this.palComp = 0;
    this.touches = []; this.stop = false;
    this.nom = []; this.fichier = {debut: 0, fin: 0, etat: 0};
    this.stockage = null;           // {lire(nom) -> Uint8Array|null, ecrire(nom, data)}
    this.hasard = 0x2F6B;
    this.dma = {dst: 0, src: 0, n: 0, val: 0};
    this.blit = {src: 0, mode: 0, pas: 0, l: 0, h: 0, x: 0, y: 0, cle: 0};
    this.poly = {x: 0, y: 0, coul: 0, pts: [], rayon: 0, x2: 0, y2: 0};
    this.txt = {x: 0, y: 0, encre: 1, fond: 0, mode: 1, taille: 1};
    this.rampe = {de: 0, a: 0, c1: [0, 0, 0], c2: [0, 0, 0]};
    this.volet = {actif: false, vers: 0, effet: 0, duree: 0, t: 0, de: 0};
    this.souris = {x: 0, y: 0, boutons: 0};
    this.canaux = new Map(); this.canal = 0; this.etatCanal = 0;
    this.son = new Son(this);
    this.con = new Console(this);
    this.cpu = new CPU((a) => this.lire(a), (a, v) => this.ecrireMem(a, v));
    this.prochainJiffy = CYCLES_JIFFY;
    this.prochaineImage = CYCLES_IMAGE;
    this.images = 0;
    this.surImage = null;
  }
  reset() {
    this.ram.fill(0); this.banque = 0; this.tranche = 0; this.irqEtat = 0; this.irqMasque = 0;
    this.pageVue = 0; this.pageDessin = 0; this.palette = palettePrincipale();
    this.con = new Console(this);
    this.son = new Son(this);
    this.fermerCanaux();
    this.touches = []; this.stop = false;
    this.cpu.reset();
  }
  lire(a) {
    if (a < 0x8000) return this.ram[a];
    if (a < 0xA000) return this.xram[(this.banque << 13) | (a & 0x1FFF)];
    if (a < 0xC000) return this.vram[((this.tranche & 31) << 13) | (a & 0x1FFF)];
    if (a >= 0xFE00 && a < 0xFF00) return this.lireES(a & 0xFF);
    return this.rom[a];
  }
  ecrireMem(a, v) {
    if (a < 0x8000) { this.ram[a] = v; return; }
    if (a < 0xA000) { this.xram[(this.banque << 13) | (a & 0x1FFF)] = v; return; }
    if (a < 0xC000) { this.vram[((this.tranche & 31) << 13) | (a & 0x1FFF)] = v; return; }
    if (a >= 0xFE00 && a < 0xFF00) this.ecrireES(a & 0xFF, v);
  }
  alea() { this.hasard = (this.hasard * 1103515245 + 12345) >>> 0; return (this.hasard >>> 16) & 255; }
  lireES(r) {
    const con = this.con;
    switch (r) {
      case 0x00: return this.banque;
      case 0x01: return this.tranche;
      case 0x02: return this.irqEtat;
      case 0x03: return this.irqMasque;
      case 0x04: return this.cpu.cycles & 255;
      case 0x05: return (this.cpu.cycles >>> 8) & 255;
      case 0x06: return (this.cpu.cycles >>> 16) & 255;
      case 0x07: return this.alea();
      case 0x08: return this.alea();
      case 0x09: return this.alea();
      case 0x0A: return this.alea();
      case 0x0F: return 0x65;                     // identifiant de la machine
      case 0x11: return con.col;
      case 0x12: return con.row;
      case 0x13: return con.encre;
      case 0x14: return con.fond;
      case 0x15: return (con.curseurVisible ? 1 : 0) | (con.inverse ? 2 : 0) | (con.transparent ? 4 : 0);
      case 0x16: return (con.pret ? 0x80 : 0) | (con.edition ? 0x40 : 0);
      case 0x17: return con.lireSaisie();
      case 0x18: return con.ch[con.row * COLS + con.col];
      case 0x20: return this.touches.length ? this.touches.shift() : 0;
      case 0x21: return Math.min(255, this.touches.length);
      case 0x22: { const s = this.stop ? 1 : 0; this.stop = false; return s; }
      case 0x30: return this.pageVue;
      case 0x31: return this.pageDessin;
      case 0x32: return this.vadr & 255;
      case 0x33: return (this.vadr >> 8) & 255;
      case 0x34: return (this.vadr >> 16) & 3;
      case 0x35: { const v = this.vram[this.vadr]; this.vadr = (this.vadr + 1) & 0x3FFFF; return v; }
      case 0x36: return this.palIndex;
      case 0x37: { const v = this.palette[this.palIndex * 3 + this.palComp]; this.avancerPal(); return v; }
      case 0x42: return this.fichier.debut & 255;
      case 0x43: return this.fichier.debut >> 8;
      case 0x44: return this.fichier.fin & 255;
      case 0x45: return this.fichier.fin >> 8;
      case 0x46: return this.fichier.etat;
      case 0x48: return this.canal;
      case 0x4A: return this.lireCanal();
      case 0x4B: return this.etatCanal;
      case 0x50: return this.dma.dst & 255;
      case 0x51: return (this.dma.dst >> 8) & 255;
      case 0x52: return (this.dma.dst >> 16) & 255;
      case 0x53: return this.dma.src & 255;
      case 0x54: return (this.dma.src >> 8) & 255;
      case 0x55: return (this.dma.src >> 16) & 255;
      case 0x56: return this.dma.n & 255;
      case 0x57: return (this.dma.n >> 8) & 255;
      case 0x58: return (this.dma.n >> 16) & 255;
      case 0x59: return this.dma.val;
      case 0xD6: return this.poly.pts.length;
      case 0xED: return this.volet.actif ? 1 : 0;
      case 0xF8: return this.souris.x & 255;
      case 0xF9: return (this.souris.x >> 8) & 255;
      case 0xFA: return this.souris.y;
      case 0xFB: return this.souris.boutons;
      case 0xE0: return this.txt.x & 255;
      case 0xE1: return (this.txt.x >> 8) & 255;
      default: if (r >= 0x60 && r < 0xC0) return this.son.lire(r - 0x60);
    }
    return 0;
  }
  avancerPal() { if (++this.palComp === 3) { this.palComp = 0; this.palIndex = (this.palIndex + 1) & 255; } }
  ecrireES(r, v) {
    const con = this.con;
    switch (r) {
      case 0x00: this.banque = v; return;
      case 0x01: this.tranche = v & 31; return;
      case 0x02: this.irqEtat &= ~v; this.majIRQ(); return;
      case 0x03: this.irqMasque = v; this.majIRQ(); return;
      case 0x10: con.ecrire(v); return;
      case 0x11: con.col = Math.min(v, COLS - 1); return;
      case 0x12: con.row = Math.min(v, ROWS - 1); return;
      case 0x13: con.encre = v; return;
      case 0x14: con.fond = v; return;
      case 0x15: con.curseurVisible = !!(v & 1); con.inverse = !!(v & 2); con.transparent = !!(v & 4); return;
      case 0x16: if (v & 1) con.commencerSaisie(); return;
      case 0x23: this.touches = []; return;
      case 0x30: this.volet.actif = false; this.pageVue = v & 3; return;
      case 0x31: this.pageDessin = v & 3; return;
      case 0x32: this.vadr = (this.vadr & 0x3FF00) | v; return;
      case 0x33: this.vadr = (this.vadr & 0x300FF) | (v << 8); return;
      case 0x34: this.vadr = (this.vadr & 0xFFFF) | ((v & 3) << 16); return;
      case 0x35: this.vram[this.vadr] = v; this.vadr = (this.vadr + 1) & 0x3FFFF; return;
      case 0x36: this.palIndex = v; this.palComp = 0; return;
      case 0x37: this.palette[this.palIndex * 3 + this.palComp] = v; this.avancerPal(); return;
      case 0x40: if (v === 0) this.nom = []; else if (this.nom.length < 64) this.nom.push(v); return;
      case 0x41: this.commandeFichier(v); return;
      case 0x42: this.fichier.debut = (this.fichier.debut & 0xFF00) | v; return;
      case 0x43: this.fichier.debut = (this.fichier.debut & 0xFF) | (v << 8); return;
      case 0x44: this.fichier.fin = (this.fichier.fin & 0xFF00) | v; return;
      case 0x45: this.fichier.fin = (this.fichier.fin & 0xFF) | (v << 8); return;
      case 0x48: this.canal = v; return;
      case 0x49: this.commandeCanal(v); return;
      case 0x4A: this.ecrireCanal(v); return;
      case 0x50: case 0x51: case 0x52: this.dma.dst = octet3(this.dma.dst, r - 0x50, v); return;
      case 0x53: case 0x54: case 0x55: this.dma.src = octet3(this.dma.src, r - 0x53, v); return;
      case 0x56: case 0x57: case 0x58: this.dma.n = octet3(this.dma.n, r - 0x56, v); return;
      case 0x59: this.dma.val = v; return;
      case 0x5A: this.commandeDMA(v); return;
      // copie de rectangle (sprites)
      case 0xC0: case 0xC1: case 0xC2: this.blit.src = octet3(this.blit.src, r - 0xC0, v); return;
      case 0xC3: this.blit.mode = v; return;
      case 0xC4: case 0xC5: this.blit.pas = octet2(this.blit.pas, r - 0xC4, v); return;
      case 0xC6: case 0xC7: this.blit.l = octet2(this.blit.l, r - 0xC6, v); return;
      case 0xC8: case 0xC9: this.blit.h = octet2(this.blit.h, r - 0xC8, v); return;
      case 0xCA: case 0xCB: this.blit.x = octet2(this.blit.x, r - 0xCA, v); return;
      case 0xCC: case 0xCD: this.blit.y = octet2(this.blit.y, r - 0xCC, v); return;
      case 0xCE: this.blit.cle = v; return;
      case 0xCF: if (v === 1) this.copierRectangle(); return;
      // polygones
      case 0xD0: case 0xD1: this.poly.x = octet2(this.poly.x, r - 0xD0, v); return;
      case 0xD2: case 0xD3: this.poly.y = octet2(this.poly.y, r - 0xD2, v); return;
      case 0xD5: this.poly.coul = v; return;
      case 0xD7: case 0xD8: this.poly.rayon = octet2(this.poly.rayon, r - 0xD7, v); return;
      case 0xD9: case 0xDA: this.poly.x2 = octet2(this.poly.x2, r - 0xD9, v); return;
      case 0xDB: case 0xDC: this.poly.y2 = octet2(this.poly.y2, r - 0xDB, v); return;
      case 0xD4: this.commandePolygone(v); return;
      // texte au pixel près
      case 0xE0: case 0xE1: this.txt.x = octet2(this.txt.x, r - 0xE0, v); return;
      case 0xE2: case 0xE3: this.txt.y = octet2(this.txt.y, r - 0xE2, v); return;
      case 0xE4: this.txt.encre = v; return;
      case 0xE5: this.txt.fond = v; return;
      case 0xE6: this.txt.mode = v; return;
      case 0xE7: this.txt.taille = v; return;
      case 0xE8: this.texteCaractere(v); return;
      // transitions entre pages (volets, fondus…)
      case 0xE9: this.volet.vers = v & 3; return;
      case 0xEA: this.volet.effet = v; return;
      case 0xEB: case 0xEC: this.volet.duree = octet2(this.volet.duree, r - 0xEB, v); return;
      case 0xED: if (v === 1) this.lancerVolet(); else this.volet.actif = false; return;
      // dégradé de palette
      case 0xF0: this.rampe.de = v; return;
      case 0xF1: this.rampe.a = v; return;
      case 0xF2: case 0xF3: case 0xF4: this.rampe.c1[r - 0xF2] = v; return;
      case 0xF5: case 0xF6: case 0xF7: this.rampe.c2[r - 0xF5] = v; return;
      case 0xFF: if (v === 1) this.degrade(); return;
      default: if (r >= 0x60 && r < 0xC0) this.son.ecrire(r - 0x60, v);
    }
  }
  // Circuit de remplissage et de copie : un octet par cycle.
  // 1 remplir la mémoire vidéo, 2 copier vidéo -> vidéo, 3 copier étendue -> vidéo,
  // 4 copier vidéo -> étendue, 5 remplir la mémoire étendue, 6 copier étendue -> étendue,
  // 7 copier étendue -> palette, 8 faire tourner des couleurs de la palette,
  // 9 fondu entre deux palettes de la mémoire étendue.
  commandeDMA(cmd) {
    const d = this.dma, n = d.n;
    if (!n) return;
    const V = this.vram, X = this.xram;
    const copier = (de, a, vers, b) => {
      if (de === vers && a < b && a + n > b) { for (let i = n - 1; i >= 0; i--) vers[(b + i) % vers.length] = de[(a + i) % de.length]; }
      else for (let i = 0; i < n; i++) vers[(b + i) % vers.length] = de[(a + i) % de.length];
    };
    switch (cmd) {
      case 1: for (let i = 0; i < n; i++) V[(d.dst + i) & 0x3FFFF] = d.val; break;
      case 2: copier(V, d.src & 0x3FFFF, V, d.dst & 0x3FFFF); break;
      case 3: copier(X, d.src & 0x1FFFFF, V, d.dst & 0x3FFFF); break;
      case 4: copier(V, d.src & 0x3FFFF, X, d.dst & 0x1FFFFF); break;
      case 5: for (let i = 0; i < n; i++) X[(d.dst + i) & 0x1FFFFF] = d.val; break;
      case 6: copier(X, d.src & 0x1FFFFF, X, d.dst & 0x1FFFFF); break;
      case 7: for (let i = 0; i < n && (d.dst + i) < 768; i++) this.palette[d.dst + i] = X[(d.src + i) & 0x1FFFFF]; break;
      case 8: {   // rotation des couleurs dst..src de la palette, de « n » crans (signé sur 16 bits)
        const a = d.dst & 255, b = d.src & 255, k = b - a + 1;
        if (k < 2) return;
        const s = ((((n << 16) >> 16) % k) + k) % k;
        if (s) {
          const avant = this.palette.slice(a * 3, (b + 1) * 3);
          for (let i = 0; i < k; i++) {
            const j = (i + s) % k;
            this.palette[(a + j) * 3] = avant[i * 3];
            this.palette[(a + j) * 3 + 1] = avant[i * 3 + 1];
            this.palette[(a + j) * 3 + 2] = avant[i * 3 + 2];
          }
        }
        this.cpu.cycles += 3 * k;
        return;
      }
      case 9: {   // fondu : palette = A + (B - A) × val / 255, A en src, B en src + 768
        for (let i = 0; i < n && (d.dst + i) < 768; i++) {
          const a = X[(d.src + i) & 0x1FFFFF], b = X[(d.src + 768 + i) & 0x1FFFFF];
          this.palette[d.dst + i] = a + Math.round((b - a) * d.val / 255);
        }
        this.cpu.cycles += 2 * n;
        return;
      }
      default: return;
    }
    this.cpu.cycles += n;
  }
  // ---- pot de peinture : remplit la zone de même couleur autour de (x, y)
  // (voisins haut, bas, gauche, droite), sur la page de dessin ; renvoie le coût
  peindre(x, y, c) {
    if (x < 0 || x >= L || y < 0 || y >= H) return 0;
    const V = this.vram, P = (this.pageDessin & 3) * ECART_PAGE, avant = V[P + y * L + x];
    if (avant === c) return 0;
    const pile = [x, y];
    let n = 0;
    while (pile.length) {
      const yy = pile.pop(), xx = pile.pop();
      let g = xx, d = xx;
      const o = P + yy * L;
      if (V[o + xx] !== avant) continue;
      while (g > 0 && V[o + g - 1] === avant) g--;
      while (d < L - 1 && V[o + d + 1] === avant) d++;
      V.fill(c, o + g, o + d + 1);
      n += d - g + 1;
      for (const ny of [yy - 1, yy + 1]) {
        if (ny < 0 || ny >= H) continue;
        const on = P + ny * L;
        let dedans = false;
        for (let i = g; i <= d; i++) {
          if (V[on + i] === avant) { if (!dedans) { pile.push(i, ny); dedans = true; } }
          else dedans = false;
        }
      }
    }
    return n * 3;
  }
  // ---- dégradé de palette : couleurs « de » à « a », de c1 à c2
  degrade() {
    const g = this.rampe, n = Math.abs(g.a - g.de), pas = g.a >= g.de ? 1 : -1;
    for (let i = 0; i <= n; i++) {
      const k = n ? i / n : 0, c = (g.de + i * pas) & 255;
      for (let j = 0; j < 3; j++) this.palette[c * 3 + j] = Math.round(g.c1[j] + (g.c2[j] - g.c1[j]) * k);
    }
    this.cpu.cycles += 3 * (n + 1);
  }
  // ---- transitions : on montre peu à peu la page « vers » à la place de la
  // page affichée, en « duree » images ; à la fin, elle devient la page affichée.
  // Effets : 0 fondu par pixels, 1 volet vers la droite, 2 volet vers le bas,
  // 3 iris, 4 rideau qui s'ouvre du centre.
  lancerVolet() {
    const v = this.volet;
    v.de = this.pageVue;
    if (v.duree < 1 || v.vers === v.de) { this.pageVue = v.vers; v.actif = false; return; }
    v.t = 0; v.actif = true;
  }
  avancerVolet() {
    const v = this.volet;
    if (!v.actif) return;
    if (++v.t >= v.duree) { v.actif = false; this.pageVue = v.vers; }
  }
  // l'image affichée : la page vue, ou le mélange de deux pages pendant une transition
  imageAffichee() {
    const v = this.volet, V = this.vram;
    if (!v.actif) { const b = this.pageVue * ECART_PAGE; return V.subarray(b, b + PAGE); }
    if (!this._compo) this._compo = new Uint8Array(PAGE);
    const o = this._compo, A = v.de * ECART_PAGE, B = v.vers * ECART_PAGE, p = v.t / v.duree;
    const hache = i => { let h = Math.imul(i ^ 0x9E3779B9, 0x85EBCA6B); h ^= h >>> 13; h = Math.imul(h, 0xC2B2AE35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    if (!this._seuils) { this._seuils = new Float32Array(PAGE); for (let i = 0; i < PAGE; i++) this._seuils[i] = hache(i); }
    const seuil = this._seuils;
    for (let y = 0, i = 0; y < H; y++) {
      for (let x = 0; x < L; x++, i++) {
        let neuf;
        switch (v.effet) {
          case 1: neuf = x < p * L; break;
          case 2: neuf = y < p * H; break;
          case 3: { const dx = x - L / 2 + 0.5, dy = y - H / 2 + 0.5; neuf = dx * dx + dy * dy < (p * 189) * (p * 189); break; }
          case 4: neuf = Math.abs(x - L / 2 + 0.5) < p * L / 2; break;
          default: neuf = seuil[i] < p;
        }
        o[i] = neuf ? V[B + i] : V[A + i];
      }
    }
    return o;
  }
  // ---- copie de rectangle (sprites) : de la mémoire vidéo ou étendue vers la
  // page de dessin, avec couleur transparente et miroirs ; découpée au bord de l'écran.
  // mode : bit 0 source en mémoire étendue, bit 1 transparence, bit 2 miroir
  // horizontal, bit 3 miroir vertical.
  copierRectangle() {
    const b = this.blit, l = b.l, h = b.h;
    if (!l || !h) return;
    const S = (b.mode & 1) ? this.xram : this.vram, masque = S.length - 1;
    const pas = b.pas || l, transp = b.mode & 2, mx = b.mode & 4, my = b.mode & 8;
    const x0 = (b.x << 16) >> 16, y0 = (b.y << 16) >> 16, V = this.vram, P = (this.pageDessin & 3) * ECART_PAGE;
    let n = 0;
    for (let j = 0; j < h; j++) {
      const y = y0 + j;
      if (y < 0 || y >= H) continue;
      const ligne = b.src + (my ? h - 1 - j : j) * pas;
      for (let i = 0; i < l; i++) {
        const x = x0 + i;
        if (x < 0 || x >= L) continue;
        const c = S[(ligne + (mx ? l - 1 - i : i)) & masque];
        n++;
        if (transp && c === b.cle) continue;
        V[P + y * L + x] = c;
      }
    }
    this.cpu.cycles += n + 16;
  }
  // ---- polygones : 1 ajouter le sommet (x, y), 2 remplir, 3 contour, 4 vider la liste
  commandePolygone(c) {
    const p = this.poly;
    if (c === 1) { if (p.pts.length < 256) p.pts.push([(p.x << 16) >> 16, (p.y << 16) >> 16]); return; }
    if (c === 4) { p.pts = []; return; }
    if (c === 5) { this.cpu.cycles += this.peindre((p.x << 16) >> 16, (p.y << 16) >> 16, p.coul) + 16; return; }
    if (c === 8) {
      // segment de (x, y) à (x2, y2) : algorithme de Bresenham, le même que l'ancienne routine en ROM
      const P = (this.pageDessin & 3) * ECART_PAGE, s16 = v => (v << 16) >> 16;
      this.cpu.cycles += this.segment(s16(p.x), s16(p.y), s16(p.x2), s16(p.y2), p.coul, P) + 16;
      return;
    }
    if (c === 6 || c === 7) { this.cpu.cycles += this.cercle((p.x << 16) >> 16, (p.y << 16) >> 16, (p.rayon << 16) >> 16, p.coul, c === 7) + 16; return; }
    const pts = p.pts, n = pts.length, V = this.vram, P = (this.pageDessin & 3) * ECART_PAGE;
    let cout = 0;
    if (c === 2 && n >= 3) {
      // règle du centre des pixels : un pixel est rempli si son centre est dans
      // le polygone (pair-impair) ; deux polygones voisins se touchent sans couture
      let ymin = H, ymax = -1;
      for (const [, y] of pts) { ymin = Math.min(ymin, y); ymax = Math.max(ymax, y); }
      ymin = Math.max(0, Math.floor(ymin)); ymax = Math.min(H - 1, Math.ceil(ymax));
      const xs = [];
      for (let y = ymin; y <= ymax; y++) {
        const yc = y + 0.5;
        xs.length = 0;
        for (let i = 0; i < n; i++) {
          const [xa, ya] = pts[i], [xb, yb] = pts[(i + 1) % n];
          if ((ya <= yc && yb > yc) || (yb <= yc && ya > yc)) xs.push(xa + (yc - ya) * (xb - xa) / (yb - ya));
        }
        xs.sort((a, b) => a - b);
        for (let k = 0; k + 1 < xs.length; k += 2) {
          let x1 = Math.ceil(xs[k] - 0.5), x2 = Math.ceil(xs[k + 1] - 0.5) - 1;
          if (x1 < 0) x1 = 0;
          if (x2 > L - 1) x2 = L - 1;
          if (x2 >= x1) { V.fill(p.coul, P + y * L + x1, P + y * L + x2 + 1); cout += x2 - x1 + 1; }
        }
        cout += 8 * n;
      }
      p.pts = [];
    } else if (c === 3 && n >= 2) {
      for (let i = 0; i < n; i++) {
        const [xa, ya] = pts[i], [xb, yb] = pts[(i + 1) % n];
        cout += this.segment(xa, ya, xb, yb, p.coul, P);
        if (n === 2) break;
      }
      p.pts = [];
    } else if (c === 2 || c === 3) p.pts = [];
    this.cpu.cycles += cout + 16;
  }
  // ---- cercle (algorithme du point milieu, le même que l'ancienne routine en ROM :
  // mêmes pixels) ; plein : rangées horizontales. Renvoie le coût en cycles.
  cercle(cx, cy, r, c, plein) {
    if (r < 0) return 0;
    const V = this.vram, P = (this.pageDessin & 3) * ECART_PAGE;
    let n = 0;
    const point = (x, y) => { if (x >= 0 && x < L && y >= 0 && y < H) V[P + y * L + x] = c; n++; };
    const rangee = (x1, x2, y) => {
      if (y < 0 || y >= H) return;
      if (x1 < 0) x1 = 0;
      if (x2 > L - 1) x2 = L - 1;
      if (x2 >= x1) { V.fill(c, P + y * L + x1, P + y * L + x2 + 1); n += x2 - x1 + 1; }
    };
    let x = r, y = 0, err = 1 - r;
    while (x >= y) {
      if (plein) {
        rangee(cx - x, cx + x, cy + y); rangee(cx - x, cx + x, cy - y);
        if (err >= 0 || y >= x) { rangee(cx - y, cx + y, cy + x); rangee(cx - y, cx + y, cy - x); }
      } else {
        point(cx + x, cy + y); point(cx - x, cy + y); point(cx + x, cy - y); point(cx - x, cy - y);
        point(cx + y, cy + x); point(cx - y, cy + x); point(cx + y, cy - x); point(cx - y, cy - x);
      }
      n += 4;
      y++;
      if (err < 0) err += 2 * y + 1;
      else { x--; err += 2 * (y - x) + 1; }
    }
    return n;
  }
  segment(x0, y0, x1, y1, c, P) {
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx + dy, n = 0;
    for (;;) {
      if (x0 >= 0 && x0 < L && y0 >= 0 && y0 < H) this.vram[P + y0 * L + x0] = c;
      n++;
      if (x0 === x1 && y0 === y1) return n;
      const e2 = 2 * e;
      if (e2 >= dy) { e += dy; x0 += sx; }
      if (e2 <= dx) { e += dx; y0 += sy; }
    }
  }
  // ---- texte au pixel près : dessine le caractère c en (x, y), agrandi « taille »
  // fois (1 à 8), puis avance x ; mode : bit 0 sans fond
  texteCaractere(c) {
    const t = this.txt, z = Math.max(1, Math.min(8, t.taille || 1));
    if (c < 32 || (c >= 128 && c < 160)) return;
    const x0 = (t.x << 16) >> 16, y0 = (t.y << 16) >> 16, V = this.vram, P = (this.pageDessin & 3) * ECART_PAGE;
    const font = this.police, sansFond = t.mode & 1;
    for (let gy = 0; gy < CH; gy++) {
      const bits = font[c * CH + gy];
      for (let gx = 0; gx < CW; gx++) {
        const allume = bits & (0x80 >> gx);
        if (!allume && sansFond) continue;
        const coul = allume ? t.encre : t.fond;
        for (let j = 0; j < z; j++) {
          const y = y0 + gy * z + j;
          if (y < 0 || y >= H) continue;
          for (let i = 0; i < z; i++) {
            const x = x0 + gx * z + i;
            if (x >= 0 && x < L) V[P + y * L + x] = coul;
          }
        }
      }
    }
    t.x = (x0 + CW * z) & 0xFFFF;
    this.cpu.cycles += CW * CH * z * z;
  }
  nomFichier() { return this.nom.map(c => String.fromCharCode(c)).join(''); }
  commandeFichier(cmd) {
    const f = this.fichier, nom = this.nomFichier();
    if (!this.stockage) { f.etat = 3; return; }
    if (cmd === 1 || cmd === 3) {          // charger / vérifier
      const d = this.stockage.lire(nom);
      if (!d || d.length < 2) { f.etat = 1; return; }
      const n = d.length - 2;
      let a = f.debut;
      if (cmd === 1) {
        for (let i = 0; i < n && a + i < 0x8000; i++) this.ram[a + i] = d[2 + i];
        f.fin = Math.min(a + n, 0x8000); f.etat = 0;
      } else {
        let ok = n === f.fin - f.debut;
        for (let i = 0; ok && i < n; i++) if (this.ram[a + i] !== d[2 + i]) ok = false;
        f.etat = ok ? 0 : 2;
      }
    } else if (cmd === 2) {                // enregistrer
      const n = Math.max(0, f.fin - f.debut);
      const d = new Uint8Array(n + 2);
      d[0] = f.debut & 255; d[1] = f.debut >> 8;
      d.set(this.ram.subarray(f.debut, f.debut + n), 2);
      f.etat = this.stockage.ecrire(nom, d) ? 0 : 3;
    }
  }
  // Fichiers de données : canaux ouverts par OPEN (numéro logique 1-255).
  // Commandes ($FE49) : 1 lire, 2 écrire, 3 ajouter (fichiers de données),
  // 4 lire, 5 écrire (fichiers programmes), 8 fermer.
  // État ($FE4B) : 0 bon, 1 introuvable, 3 erreur, 64 fin du fichier.
  commandeCanal(cmd) {
    const nom = this.nomFichier(), lf = this.canal;
    this.etatCanal = 0;
    if (cmd === 8) {
      const c = this.canaux.get(lf);
      if (c && c.ecriture && this.stockage) this.stockage.ecrire(c.nom, Uint8Array.from(c.donnees), c.type);
      this.canaux.delete(lf);
      return;
    }
    if (!this.stockage) { this.etatCanal = 3; return; }
    const type = cmd >= 4 ? 'prg' : 'seq';
    if (cmd === 1 || cmd === 4) {
      const d = this.stockage.lire(nom, type);
      if (!d) { this.etatCanal = 1; return; }
      this.canaux.set(lf, {nom, type, ecriture: false, donnees: d, pos: 0});
    } else if (cmd === 2 || cmd === 5) {
      this.canaux.set(lf, {nom, type, ecriture: true, donnees: [], pos: 0});
    } else if (cmd === 3) {
      const d = this.stockage.lire(nom, type);
      this.canaux.set(lf, {nom, type, ecriture: true, donnees: d ? Array.from(d) : [], pos: 0});
    } else this.etatCanal = 3;
  }
  lireCanal() {
    const c = this.canaux.get(this.canal);
    if (!c || c.ecriture) { this.etatCanal = 3; return 13; }
    if (c.pos >= c.donnees.length) { this.etatCanal = 64; return 13; }
    const v = c.donnees[c.pos++];
    if (v === 13 && c.donnees[c.pos] === 10) c.pos++;      // fin de ligne 13 10 : un seul 13
    this.etatCanal = c.pos >= c.donnees.length ? 64 : 0;
    return v;
  }
  ecrireCanal(v) {
    const c = this.canaux.get(this.canal);
    if (!c || !c.ecriture) { this.etatCanal = 3; return; }
    c.donnees.push(v); this.etatCanal = 0;
  }
  fermerCanaux() { for (const lf of Array.from(this.canaux.keys())) { this.canal = lf; this.commandeCanal(8); } }
  majIRQ() { this.cpu.irqLine = (this.irqEtat & this.irqMasque) !== 0; }
  // touches venant de l'hôte
  appuyer(code) {
    if (this.touches.length < 65536) this.touches.push(code);
  }
  appuyerStop() { this.stop = true; this.touches = []; }
  // ---- listing d'un programme BASIC en texte (pour un fichier .bas)
  // Les mots-clés sont lus dans les tables de la ROM (RESLST puis XRESLST).
  motsCles() {
    if (this._mots) return this._mots;
    const r = this.rom, chercher = (motif) => {
      for (let a = 0xC000; a < 0x10000 - motif.length; a++) {
        let ok = true;
        for (let i = 0; i < motif.length && ok; i++) if (r[a + i] !== motif[i]) ok = false;
        if (ok) return a;
      }
      return -1;
    };
    const code = t => Array.from(t).map((c, i, a) => c.charCodeAt(0) | (i === a.length - 1 ? 0x80 : 0));
    const mots = [];
    for (const debut of [code('END').concat(code('FOR')), code('CLS').concat(code('PSET'))]) {
      let a = chercher(debut), mot = '';
      if (a < 0) continue;
      while (r[a]) { mot += String.fromCharCode(r[a] & 0x7F); if (r[a] & 0x80) { mots.push(mot); mot = ''; } a++; }
    }
    return (this._mots = mots);           // mots[0] = jeton $80
  }
  // octets : Uint8Array du programme (sans l'adresse de chargement) ; texte UTF-8
  listerBASIC(octets) {
    const mots = this.motsCles(), lignes = [];
    const car = c => c === 0xFF ? 'π' : (ISO15_INV[c] || String.fromCharCode(c));
    let p = 0;
    while (p + 4 <= octets.length) {
      if (!(octets[p] | octets[p + 1])) break;
      let t = String(octets[p + 2] | (octets[p + 3] << 8)) + ' ';
      p += 4;
      let guillemets = false, rem = false, data = false;
      while (p < octets.length && octets[p] !== 0) {
        const c = octets[p++];
        if (c === 34) guillemets = !guillemets;
        if (guillemets || rem || c < 0x80 || c === 0xFF || (data && c !== 58)) {
          if (data && !guillemets && c === 58) data = false;
          t += car(c);
          continue;
        }
        if (data && c === 58) { data = false; t += ':'; continue; }
        const mot = mots[c - 0x80];
        if (mot === undefined) { t += car(c); continue; }
        t += mot;
        if (mot === 'REM') rem = true;
        if (mot === 'DATA') data = true;
      }
      p++;
      lignes.push(t);
    }
    return lignes.length ? lignes.join('\n') + '\n' : '';
  }
  // le programme en mémoire, en texte
  programmeEnTexte() {
    const debut = this.ram[0x28] | (this.ram[0x29] << 8), fin = this.ram[0x2A] | (this.ram[0x2B] << 8);
    return this.listerBASIC(this.ram.subarray(debut, Math.max(debut, fin)));
  }
  // ---- état complet (Uint8Array) ; voir plus haut le format
  sauverEtat(info) {
    const m = {}, c = {};
    for (const k of CHAMPS_MACHINE) m[k] = versJSON(this[k]);
    for (const k of CHAMPS_CPU) c[k] = this.cpu[k];
    const entete = {format: 'REBOOT 65 état', version: 1, rom: signatureROM(this.rom), info: info || {},
      machine: m, cpu: c, con: versJSON(this.con, ['m']), son: versJSON(this.son, ['m'])};
    const j = new TextEncoder().encode(JSON.stringify(entete));
    const o = new Uint8Array(8 + j.length + this.ram.length + this.xram.length + this.vram.length);
    o.set([0x52, 0x36, 0x35, 0x45], 0);                     // « R65E »
    new DataView(o.buffer).setUint32(4, j.length, true);
    let p = 8;
    o.set(j, p); p += j.length;
    o.set(this.ram, p); p += this.ram.length;
    o.set(this.xram, p); p += this.xram.length;
    o.set(this.vram, p);
    return o;
  }
  // lit l'en-tête d'un état (null si ce n'est pas un état de REBOOT 65)
  static enteteEtat(o) {
    if (!o || o.length < 8 || o[0] !== 0x52 || o[1] !== 0x36 || o[2] !== 0x35 || o[3] !== 0x45) return null;
    const n = new DataView(o.buffer, o.byteOffset, o.byteLength).getUint32(4, true);
    try { return JSON.parse(new TextDecoder().decode(o.subarray(8, 8 + n))); } catch (e) { return null; }
  }
  memeROM(entete) { return entete && entete.rom === signatureROM(this.rom); }
  chargerEtat(o) {
    const e = Machine.enteteEtat(o);
    if (!e || e.version !== 1) throw new Error('Ce fichier n\'est pas un état de REBOOT 65.');
    const n = new DataView(o.buffer, o.byteOffset, o.byteLength).getUint32(4, true);
    let p = 8 + n;
    if (o.length < p + this.ram.length + this.xram.length + this.vram.length) throw new Error('État incomplet.');
    this.ram.set(o.subarray(p, p + this.ram.length)); p += this.ram.length;
    this.xram.set(o.subarray(p, p + this.xram.length)); p += this.xram.length;
    this.vram.set(o.subarray(p, p + this.vram.length));
    for (const k of CHAMPS_MACHINE) if (e.machine[k] !== undefined) this[k] = deJSON(e.machine[k]);
    for (const k of CHAMPS_CPU) if (e.cpu[k] !== undefined) this.cpu[k] = e.cpu[k];
    this.con = new Console(this); Object.assign(this.con, deJSON(e.con));
    this.son = new Son(this); Object.assign(this.son, deJSON(e.son));
    return e;
  }
  // fait tourner la machine pendant « cycles » cycles
  executer(cycles) {
    const cpu = this.cpu, fin = cpu.cycles + cycles;
    while (cpu.cycles < fin) {
      // traiter les touches si l'éditeur attend une ligne
      if (this.con.edition && this.touches.length) {
        while (this.con.edition && this.touches.length) this.con.touche(this.touches.shift());
      }
      const cible = Math.min(fin, this.prochainJiffy, this.prochaineImage);
      if (cible > cpu.cycles) cpu.run(cible - cpu.cycles);
      if (cpu.cycles >= this.prochainJiffy) { this.prochainJiffy += CYCLES_JIFFY; this.irqEtat |= 1; this.majIRQ(); }
      if (cpu.cycles >= this.prochaineImage) {
        this.prochaineImage += CYCLES_IMAGE; this.irqEtat |= 2; this.majIRQ(); this.images++;
        this.avancerVolet();
        if (this.surImage) this.surImage();
      }
    }
  }
}

const api = {Machine, Console, Son, FREQ, CYCLES_IMAGE, L, H, PAGE, ECART_PAGE, COLS, ROWS, palettePrincipale};
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else root.Reboot65 = api;
})(typeof window !== 'undefined' ? window : this);
