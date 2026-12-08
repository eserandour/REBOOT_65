// moniteur.js — REBOOT 65
// Moniteur (mémoire, désassembleur, assembleur ligne à ligne) et
// chargement d'un source assembleur complet dans la machine.
// Fonctionne dans le navigateur et avec Node. © 2026 ENTROPIE, licence MIT.

(function (root) {
'use strict';
const Asm65 = (typeof module !== 'undefined' && module.exports) ? require('../outils/asm65.js') : root.Asm65;

// table inverse : opcode -> [mnémonique, mode]
const DIS = new Array(256);
for (const mn in Asm65.OPS) for (const mode in Asm65.OPS[mn]) DIS[Asm65.OPS[mn][mode]] = [mn, mode];
const LONG = {imp:1,acc:1,imm:2,zp:2,zpx:2,zpy:2,indx:2,indy:2,zpind:2,rel:2,abs:3,absx:3,absy:3,ind:3,absxind:3,zprel:3};

const h2 = v => v.toString(16).toUpperCase().padStart(2, '0');
const h4 = v => v.toString(16).toUpperCase().padStart(4, '0');
const h6 = v => v.toString(16).toUpperCase().padStart(6, '0');

class Moniteur {
  constructor(m) { this.m = m; this.suiteM = 0; this.suiteD = 0xC000; this.suiteX = 0; this.suiteA = 0; }

  // lecture sans effet de bord (les registres $FE00-$FEFF ne sont pas lus)
  peek(a) {
    a &= 0xFFFF;
    if (a >= 0xFE00 && a < 0xFF00) return -1;
    return this.m.lire(a);
  }
  poke(a, v) {
    a &= 0xFFFF;
    if (a >= 0xC000) return false;          // ROM et registres
    this.m.ecrireMem(a, v & 255);
    return true;
  }

  // désassemble une instruction : [texte, longueur]
  instruction(a) {
    const op = this.peek(a);
    if (op < 0) return ['--', 1];
    const d = DIS[op];
    if (!d) return ['.byte $' + h2(op), 1];
    const [mn, mode] = d, n = LONG[mode];
    const b1 = this.peek(a + 1), b2 = this.peek(a + 2), w = b1 | (b2 << 8);
    let t;
    switch (mode) {
      case 'imp': t = mn; break;
      case 'acc': t = mn + ' A'; break;
      case 'imm': t = mn + ' #$' + h2(b1); break;
      case 'zp': t = mn + ' $' + h2(b1); break;
      case 'zpx': t = mn + ' $' + h2(b1) + ',X'; break;
      case 'zpy': t = mn + ' $' + h2(b1) + ',Y'; break;
      case 'indx': t = mn + ' ($' + h2(b1) + ',X)'; break;
      case 'indy': t = mn + ' ($' + h2(b1) + '),Y'; break;
      case 'zpind': t = mn + ' ($' + h2(b1) + ')'; break;
      case 'abs': t = mn + ' $' + h4(w); break;
      case 'absx': t = mn + ' $' + h4(w) + ',X'; break;
      case 'absy': t = mn + ' $' + h4(w) + ',Y'; break;
      case 'ind': t = mn + ' ($' + h4(w) + ')'; break;
      case 'absxind': t = mn + ' ($' + h4(w) + ',X)'; break;
      case 'rel': t = mn + ' $' + h4((a + 2 + (b1 < 128 ? b1 : b1 - 256)) & 0xFFFF); break;
      case 'zprel': t = mn + ' $' + h2(b1) + ',$' + h4((a + 3 + (b2 < 128 ? b2 : b2 - 256)) & 0xFFFF); break;
    }
    return [t, n];
  }

  desassembler(a, fin) {
    const l = [];
    let k = 0;
    while (k < 200 && (fin === undefined ? k < 16 : a <= fin)) {
      const [t, n] = this.instruction(a);
      const oct = [];
      for (let i = 0; i < n; i++) { const v = this.peek(a + i); oct.push(v < 0 ? '--' : h2(v)); }
      l.push('$' + h4(a) + '  ' + oct.join(' ').padEnd(9) + '  ' + t);
      a = (a + n) & 0xFFFF; k++;
    }
    this.suiteD = a;
    return l.join('\n');
  }

  memoire(a, fin, etendue) {
    const l = [];
    if (fin === undefined) fin = a + 127;
    for (let k = 0; a <= fin && k < 256; k++, a += 8) {
      const o = [], c = [];
      for (let i = 0; i < 8; i++) {
        const v = etendue ? this.m.xram[(a + i) & 0x1FFFFF] : this.peek(a + i);
        o.push(v < 0 ? '--' : h2(v));
        c.push(v < 32 || (v >= 127 && v < 160) || v < 0 ? '.' : String.fromCharCode(v));
      }
      l.push((etendue ? '$' + h6(a) : '$' + h4(a & 0xFFFF)) + '  ' + o.join(' ') + '  ' + c.join(''));
    }
    if (etendue) this.suiteX = a; else this.suiteM = a & 0xFFFF;
    return l.join('\n');
  }

  // assemble une ligne à l'adresse a
  assemblerLigne(a, texte) {
    const r = Asm65.assemble([{name: 'ligne', text: '* = $' + h4(a) + '\n ' + texte}]);
    if (r.errors.length) return {erreur: r.errors[0].replace(/^ligne:\d+ : /, '')};
    const oct = [];
    for (let i = a; i < a + 3; i++) if (r.used[i]) oct.push(r.image[i]);
    if (!oct.length) return {erreur: 'rien à assembler'};
    for (let i = 0; i < oct.length; i++) if (!this.poke(a + i, oct[i])) return {erreur: 'adresse en ROM'};
    return {n: oct.length};
  }

  // assemble un source complet et le charge ; banque : banque utilisée pour $8000-$9FFF
  charger(source, banque) {
    const r = Asm65.assemble([{name: 'source', text: source}]);
    if (r.errors.length) return {erreurs: r.errors.map(e => e.replace(/^source:/, 'ligne '))};
    let n = 0, min = -1, max = -1;
    const m = this.m;
    for (let a = 0; a < 0x10000; a++) {
      if (!r.used[a]) continue;
      if (a >= 0xC000) return {erreurs: ['ligne ? : l\'adresse $' + h4(a) + ' est en ROM ou dans les registres']};
      if (a < 0x8000) m.ram[a] = r.image[a];
      else if (a < 0xA000) m.xram[((banque & 255) << 13) | (a & 0x1FFF)] = r.image[a];
      else m.vram[((m.tranche & 31) << 13) | (a & 0x1FFF)] = r.image[a];
      n++; if (min < 0) min = a; max = a;
    }
    return {n, min, max, symboles: r.symbols};
  }

  registres() {
    const c = this.m.cpu, p = c.p;
    const f = 'NV-BDIZC'.split('').map((x, i) => (p & (0x80 >> i)) ? x : '.').join('');
    return 'PC=$' + h4(c.pc) + '  A=$' + h2(c.a) + '  X=$' + h2(c.x) + '  Y=$' + h2(c.y) +
      '  S=$' + h2(c.s) + '  P=' + f + '  banque=' + this.m.banque + '  cycles=' + c.cycles;
  }

  // ---- interprète une commande ; renvoie le texte à afficher
  commande(ligne) {
    const t = ligne.trim();
    if (!t) return '';
    const c = t[0].toLowerCase();
    const args = t.slice(1).trim();
    const nb = s => { s = s.trim(); if (s[0] === '#') return parseInt(s.slice(1), 10); return parseInt(s.replace(/^\$/, ''), 16); };
    const parts = args ? args.split(/[\s,]+/) : [];
    const n = parts.map(nb);
    if (n.some(isNaN) && !'a:'.includes(c)) return '? nombre illisible (hexadécimal, ou décimal précédé de #)';
    switch (c) {
      case 'm': return this.memoire(parts.length ? n[0] : this.suiteM, n[1]);
      case 'x': return this.memoire(parts.length ? n[0] : this.suiteX, n[1], true);
      case 'd': return this.desassembler(parts.length ? n[0] : this.suiteD, n[1]);
      case 'r': return this.registres();
      case 'a': {
        const p = args.match(/^(\S+)\s+(.*)$/);
        if (!p) return '? syntaxe : a adresse instruction   (ex. : a 0380 LDA #$41)';
        const adr = nb(p[1]);
        if (isNaN(adr)) return '? adresse illisible';
        const r = this.assemblerLigne(adr, p[2]);
        if (r.erreur) return '? ' + r.erreur;
        const [txt] = this.instruction(adr);
        this.suiteA = adr + r.n;
        return '$' + h4(adr) + '  ' + txt + '\n(suite : a ' + h4(this.suiteA) + ' ...)';
      }
      case ':': {
        if (parts.length < 2) return '? syntaxe : : adresse octet octet ...';
        for (let i = 1; i < n.length; i++) if (!this.poke(n[0] + i - 1, n[i])) return '? adresse en ROM';
        return this.memoire(n[0], n[0] + n.length - 2);
      }
      case 'f': {
        if (parts.length < 3) return '? syntaxe : f début fin valeur';
        for (let a = n[0]; a <= n[1]; a++) if (!this.poke(a, n[2])) return '? adresse en ROM';
        return (n[1] - n[0] + 1) + ' octets remplis';
      }
      case 'g': return null;     // traité par la page (tape SYS dans le BASIC)
      case 'h': case '?': return AIDE;
    }
    return '? commande inconnue (h pour l\'aide)';
  }
}

const AIDE = [
  'm [début] [fin]     afficher la mémoire (hexadécimal)',
  'x [début] [fin]     afficher la mémoire étendue (adresses de 0 à 1FFFFF)',
  'd [début] [fin]     désassembler',
  'a adresse instr.    assembler une instruction (ex. : a 0380 LDA #$41)',
  ': adresse octets    écrire des octets (ex. : : 0380 A9 41 60)',
  'f début fin valeur  remplir',
  'r                   registres du processeur',
  'g adresse           lancer (tape SYS adresse dans le BASIC)',
  'Nombres en hexadécimal ($ facultatif), ou en décimal précédés de #.',
  'Les registres $FE00-$FEFF ne sont pas lus par le moniteur.'
].join('\n');

if (typeof module !== 'undefined' && module.exports) module.exports = {Moniteur, AIDE};
else root.Moniteur = Moniteur;
})(typeof window !== 'undefined' ? window : this);
