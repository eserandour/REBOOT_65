// tester.js — REBOOT 65 : fait tourner la machine sans navigateur.
// Usage : node outils/tester.js            (suite de tests)
//         require('./tester.js').demarrer() (pour d'autres scripts)
const fs = require('fs');
const path = require('path');
const {Machine, COLS, ROWS} = require('../src/machine.js');
const Police = require('../src/police.js');

function iso(s) {
  const t = {'€':0xA4,'Œ':0xBC,'œ':0xBD,'Ÿ':0xBE,'π':0xFF};
  return Array.from(s).map(c => t[c] !== undefined ? t[c] : c.charCodeAt(0));
}
function texte(codes) {
  const t = {0xA4:'€',0xBC:'Œ',0xBD:'œ',0xBE:'Ÿ',0xFF:'π'};
  return codes.map(c => t[c] || String.fromCharCode(c)).join('');
}

function demarrer(rom) {
  rom = rom || fs.readFileSync(path.join(__dirname, '../rom/rom.bin'));
  const m = new Machine(new Uint8Array(rom), Police.construire(false));
  const fichiers = {};
  m.stockage = {lire: (n, t) => fichiers[(t || 'prg') + ':' + n] || null, ecrire: (n, d, t) => { fichiers[(t || 'prg') + ':' + n] = d; return true; }};
  m.fichiers = fichiers;
  m.reset();
  m.executer(8000000 * 0.5);
  m.ecran = () => {
    const l = [];
    for (let r = 0; r < ROWS; r++) l.push(texte(Array.from(m.con.ch.slice(r * COLS, r * COLS + COLS))).replace(/\s+$/, ''));
    while (l.length && !l[l.length - 1]) l.pop();
    return l.join('\n');
  };
  m.taper = (s, secondes) => {
    for (const c of iso(s.replace(/\n/g, '\r'))) m.appuyer(c);
    m.executer(8000000 * (secondes || 0.3));
  };
  m.attendre = (s) => m.executer(8000000 * s);
  return m;
}

module.exports = {demarrer, iso, texte};

if (require.main === module) {
  const m = demarrer();
  console.log(m.ecran());
  console.log('-----');
  m.taper('print 2+2, "héllo ÉTÉ", 3/7\n');
  m.taper('10 for i=1 to 3:print i;sin(i):next\n20 print "fin"\nlist\nrun\n', 1);
  console.log(m.ecran());
}
