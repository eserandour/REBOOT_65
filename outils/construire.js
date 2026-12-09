// construire.js — REBOOT 65
// Assemble la ROM (BASIC + KERNAL), écrit rom/rom.bin et rom/rom.sym,
// et produit la page autonome index.html.
// Usage : node outils/construire.js
const fs = require('fs');
const path = require('path');
const {assemble} = require('./asm65.js');

const ici = path.join(__dirname, '..');
const lire = f => fs.readFileSync(path.join(ici, f), 'utf8');

const r = assemble([
  {name: 'src/basic.s', text: lire('src/basic.s')},
  {name: 'src/kernal.s', text: lire('src/kernal.s')},
  {name: 'src/graphisme.s', text: lire('src/graphisme.s')},
  {name: 'src/son.s', text: lire('src/son.s')},
]);
if (r.errors.length) { r.errors.forEach(e => console.error(e)); process.exit(1); }

const S = r.symbols;
const finBasic = S.LASTWR, debutKernal = S.KRESET;
if (finBasic > debutKernal) { console.error('Le BASIC déborde sur le KERNAL'); process.exit(1); }
for (let a = 0xFE00; a < 0xFF00; a++) if (r.used[a]) { console.error('du code est placé sur les registres $FE00-$FEFF'); process.exit(1); }
let finKernal = debutKernal, finGraph = S.XSTDSP;
for (let a = debutKernal; a < S.XSTDSP; a++) if (r.used[a]) finKernal = a;
let finSon = S.ARGVOIX;
for (let a = S.XSTDSP; a < S.ARGVOIX; a++) if (r.used[a]) finGraph = a;
for (let a = S.ARGVOIX; a < 0xFE00; a++) if (r.used[a]) finSon = a;
if (finGraph >= S.ARGVOIX) { console.error('Le graphisme déborde sur le son'); process.exit(1); }
if (finKernal >= S.XSTDSP) { console.error('Le KERNAL déborde sur le graphisme'); process.exit(1); }
for (let a = 0xFF00; a < 0xFFA0; a++) if (r.used[a]) { console.error('code en $FF00-$FF9F'); process.exit(1); }

const rom = r.image.slice(0xC000, 0x10000);
fs.mkdirSync(path.join(ici, 'rom'), {recursive: true});
fs.writeFileSync(path.join(ici, 'rom/rom.bin'), rom);
const noms = Object.keys(S).filter(n => !/^\d/.test(n)).sort((a, b) => S[a] - S[b]);
fs.writeFileSync(path.join(ici, 'rom/rom.sym'),
  noms.map(n => n.padEnd(12) + ' $' + (S[n] & 0xFFFF).toString(16).toUpperCase().padStart(4, '0')).join('\n') + '\n');

function exemples() {
  const d = path.join(ici, 'exemples'), r = {};
  if (!fs.existsSync(d)) return r;
  for (const f of fs.readdirSync(d).sort()) if (f.endsWith('.bas')) r[f.replace(/\.bas$/, '')] = fs.readFileSync(path.join(d, f), 'utf8');
  return r;
}
const version = lire('VERSION').trim();
let page = lire('src/index.html').replace(/\{\{VERSION\}\}/g, version);
// Les scripts de la page, dans l'ordre de chargement. « lecteur » : la machine et
// la page de lecture, gardés dans une œuvre publiée ; « studio » : les outils de
// création, retirés de l'œuvre publiée (voir src/ui/publier.js).
const SCRIPTS = [
  ['lecteur', 'src/bus.js'], ['lecteur', 'src/cpu65c02.js'], ['lecteur', 'src/machine.js'], ['lecteur', 'src/police.js'],
  ['studio', 'outils/asm65.js'], ['studio', 'src/moniteur.js'], ['studio', 'src/images.js'],
  ['lecteur', {code: 'window.REBOOT65_ROM = "' + Buffer.from(rom).toString('base64') + '";'}],
  ['studio', {code: 'window.REBOOT65_EXEMPLES = ' + JSON.stringify(exemples()) + ';'}],
  ['lecteur', 'src/ui/noyau.js'], ['lecteur', 'src/ui/entrees.js'], ['lecteur', 'src/ui/son.js'],
  ['lecteur', 'src/ui/affichage.js'], ['lecteur', 'src/ui/video.js'], ['lecteur', 'src/ui/etat.js'],
  ['lecteur', 'src/ui/oeuvre.js'],
  ['studio', 'src/ui/programmes.js'], ['studio', 'src/ui/outils.js'], ['studio', 'src/ui/fichiers.js'],
  ['studio', 'src/ui/publier.js'],
  ['lecteur', 'src/ui/demarrage.js'],
];
for (const [, f] of SCRIPTS) if (typeof f === 'string' && /<\/script/i.test(lire(f))) { console.error(f + ' contient « </script »'); process.exit(1); }
const scripts = SCRIPTS.map(([role, f]) =>
  '<script data-r65="' + role + '">\n' + (typeof f === 'string' ? lire(f) : f.code) + '\n</script>').join('\n');
page = page.replace('<!--SCRIPTS-->', () => scripts);
fs.writeFileSync(path.join(ici, 'index.html'), page);

const h = v => '$' + v.toString(16).toUpperCase().padStart(4, '0');
console.log('BASIC  : $C000-' + h(finBasic - 1) + ' (' + (finBasic - 0xC000) + ' octets)');
console.log('KERNAL : ' + h(debutKernal) + '-' + h(finKernal) + ' (' + (finKernal - debutKernal + 1) + ' octets)');
console.log('GRAPH. : ' + h(S.XSTDSP) + '-' + h(finGraph) + ' (' + (finGraph - S.XSTDSP + 1) + ' octets)');
console.log('SON    : ' + h(S.ARGVOIX) + '-' + h(finSon) + ' (' + (finSon - S.ARGVOIX + 1) + ' octets)');
require('./manuel.js');
// le numéro de version du README suit le fichier VERSION
{
  const f = path.join(ici, 'README.md'), r = fs.readFileSync(f, 'utf8');
  const n = r.replace(/^Version [0-9.]+[a-z]*\./m, 'Version ' + version + '.');
  if (n !== r) fs.writeFileSync(f, n);
}
console.log('version: ' + version);
console.log('page   : index.html (' + Math.round(page.length / 1024) + ' Ko)');
