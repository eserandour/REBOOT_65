// verifier_exemples.js — REBOOT 65
// Assemble et exécute les exemples du manuel d'assembleur, et vérifie ce
// qu'ils écrivent à l'écran. Avec --images, refait aussi les captures
// d'écran du manuel (images/*.png, 640 × 400).
//   node doc/assembleur/verifier_exemples.js [--images]
// © 2026 ENTROPIE, licence MIT.
'use strict';
const fs = require('fs'), path = require('path');
const ICI = __dirname, RACINE = path.join(ICI, '..', '..');
const {demarrer} = require(path.join(RACINE, 'outils/tester.js'));
const Asm65 = require(path.join(RACINE, 'outils/asm65.js'));
const png = require(path.join(RACINE, 'outils/png.js'));

const LANCER = 'BANK 255:SYS 32768\n';
// fichier, commande tapée, secondes, texte attendu à l'écran (ou null), image, presser Échap
const EXEMPLES = [
  ['bonjour.s', LANCER, 0.5, "Bonjour de l'assembleur ! Ça marche.\n"],
  ['chiffres.s', LANCER, 0.5, '0123456789\n'],
  ['couleur.s', LANCER, 0.5, 'ÉCRIT EN JAUNE', 'couleur.png'],
  ['ecrire.s', LANCER, 0.5, 'Première ligne,\ndeuxième ligne.\n'],
  ['hexa.s', LANCER, 0.5, '$1715\n'],
  ['clavier.s', LANCER + 'aZé9q', 0.5, 'a=097\nZ=090\né=233\n9=057\n'],
  ['rayons.s', LANCER, 1, null, 'rayons.png'],
  ['motif.s', LANCER, 2, null, 'motif.png', true],
  ['remplir.s', LANCER, 0.5, null, 'remplir.png'],
  ['arpege.s', LANCER, 2, null],
  ['etoiles.s', '10 cls 0:poke 179,64\n20 bank 255:sys 32768\n30 print "fin"\nrun\n', 3, 'fin\n', 'etoiles.png', true],
  ['brk.s', LANCER, 0.5, 'BRK $8002\n'],
  ['sol_lettres.s', LANCER, 0.4, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ\n'],
  ['sol_envers.s', LANCER, 0.4, 'FITNETTA EVÈLÉ\n'],
  ['sol_sous.s', LANCER, 0.4, '12F0\n'],
  ['sol_rectangle.s', LANCER, 0.4, null],
];

function charger(m, fichier) {
  const r = Asm65.assemble([{name: fichier, text: fs.readFileSync(path.join(ICI, 'exemples', fichier), 'utf8')}]);
  if (r.errors.length) return r.errors.join('\n');
  for (let a = 0; a < 0x10000; a++) if (r.used[a]) {
    if (a < 0x8000) m.ram[a] = r.image[a];
    else if (a < 0xA000) m.xram[(255 << 13) | (a & 0x1FFF)] = r.image[a];
    else return fichier + ' : code hors de la mémoire vive ou de la banque 255';
  }
  return null;
}

function capture(m, nom) {
  const p = m.palette, pg = m.pageVue * 0x10000;
  fs.writeFileSync(path.join(ICI, 'images', nom), png.write(640, 400, (x, y) => {
    const v = m.vram[pg + (y >> 1) * 320 + (x >> 1)]; return [p[v * 3], p[v * 3 + 1], p[v * 3 + 2]];
  }));
}

// renvoie la liste des erreurs (vide si tout va bien)
function verifier(images) {
  const erreurs = [];
  const fichiers = fs.readdirSync(path.join(ICI, 'exemples')).filter(f => f.endsWith('.s'));
  for (const f of fichiers) if (!EXEMPLES.some(e => e[0] === f)) erreurs.push(f + ' : exemple non vérifié');
  for (const [f, commande, secondes, attendu, image, echap] of EXEMPLES) {
    const m = demarrer();
    const e = charger(m, f);
    if (e) { erreurs.push(f + ' : ' + e); continue; }
    m.taper(commande, 0.3);
    m.executer(Math.round(8000000 * secondes));
    if (echap) { m.appuyerStop(); m.attendre(0.5); }
    const ecran = m.ecran();
    if (attendu && !ecran.includes(attendu)) erreurs.push(f + ' : « ' + attendu.trim() + ' » attendu à l\'écran');
    if (/ERROR/.test(ecran)) erreurs.push(f + ' : erreur du BASIC');
    if (!/READY\.\n*$/.test(ecran.trimEnd() + '\n') && !ecran.trimEnd().endsWith('READY.')) erreurs.push(f + ' : pas revenu au BASIC');
    if (images && image) capture(m, image);
  }
  return erreurs;
}

if (require.main === module) {
  const erreurs = verifier(process.argv.includes('--images'));
  if (erreurs.length) { console.log(erreurs.join('\n')); process.exit(1); }
  console.log(EXEMPLES.length + ' exemples vérifiés.');
}
module.exports = {verifier, EXEMPLES};
