// verifier_conversion.js — REBOOT 65
// Vérifie que la traduction moderne du BASIC (origine/basic_origine.s)
// donne exactement les mêmes octets que le source Microsoft d'origine
// (origine/m6502.asm) assemblé par macro10.py.
// Nécessite Python 3.  Usage : node outils/verifier_conversion.js
const {execFileSync} = require('child_process');
const fs = require('fs');
const path = require('path');
const {assemble} = require('./asm65.js');
const ici = path.join(__dirname, '..');
const tmp = path.join(ici, 'build');
fs.mkdirSync(tmp, {recursive: true});

execFileSync('python3', [path.join(__dirname, 'macro10.py'), path.join(ici, 'origine/m6502.asm'),
  path.join(tmp, 'basic_ref.bin'), path.join(tmp, 'basic_origine.s'), 'REALIO=3', 'LNGERR=1'], {stdio: 'inherit'});

const ref = fs.readFileSync(path.join(tmp, 'basic_ref.bin'));
const r = assemble([{name: 'basic_origine.s', text: fs.readFileSync(path.join(tmp, 'basic_origine.s'), 'utf8')}]);
if (r.errors.length) { console.error(r.errors.join('\n')); process.exit(1); }
let diff = 0;
for (let i = 0; i < 65536; i++) if (ref[i] !== r.image[i]) diff++;
const memeTexte = fs.readFileSync(path.join(tmp, 'basic_origine.s'), 'utf8') === fs.readFileSync(path.join(ici, 'origine/basic_origine.s'), 'utf8');
console.log(diff === 0 ? 'Traduction exacte : 0 octet différent sur 65 536.' : diff + ' octets différents !');
console.log(memeTexte ? 'origine/basic_origine.s est à jour.' : 'origine/basic_origine.s diffère de la traduction régénérée.');
process.exit(diff ? 1 : 0);
