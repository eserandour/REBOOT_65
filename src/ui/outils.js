// ui/outils.js — REBOOT 65 (studio) : panneaux sous l'écran, moniteur, assembleur.
// © 2026 ENTROPIE, licence MIT.
(function () {
'use strict';
const U = window.R65UI, m = U.m;

// ---- panneaux (moniteur, assembleur, fichiers) : un seul ouvert à la fois
const mon = new window.Moniteur(m);
document.querySelectorAll('button.onglet').forEach(b => b.addEventListener('click', () => {
  const p = document.getElementById(b.dataset.panneau), ouvrir = p.hidden;
  document.querySelectorAll('.panneau').forEach(x => x.hidden = true);
  document.querySelectorAll('button.onglet').forEach(x => x.classList.remove('ouvert'));
  if (ouvrir) {
    p.hidden = false; b.classList.add('ouvert');
    if (p.id === 'pMoniteur') document.getElementById('monCmd').focus();
    U.bus.emit('panneau:ouvert', p.id);
  }
}));

// ---- moniteur
const monSortie = document.getElementById('monSortie'), monCmd = document.getElementById('monCmd');
const histo = []; let histoPos = 0;
function monEcrire(t) { monSortie.textContent += '\n' + t; monSortie.scrollTop = monSortie.scrollHeight; }
monCmd.addEventListener('keydown', e => {
  if (e.key === 'ArrowUp') { if (histoPos > 0) monCmd.value = histo[--histoPos]; e.preventDefault(); return; }
  if (e.key === 'ArrowDown') { if (histoPos < histo.length) monCmd.value = histo[++histoPos] || ''; e.preventDefault(); return; }
  if (e.key !== 'Enter') return;
  const t = monCmd.value; monCmd.value = '';
  if (!t.trim()) return;
  histo.push(t); histoPos = histo.length;
  monEcrire('> ' + t);
  let r = mon.commande(t);
  if (r === null) {
    const a = parseInt(t.slice(1).trim().replace(/^\$/, ''), 16);
    if (isNaN(a)) r = '? syntaxe : g adresse';
    else r = U.taperSiPret('SYS ' + a + '\n') ? 'SYS ' + a + ' tapé dans le BASIC' : '? le BASIC n\'attend pas de commande (programme en cours ?)';
  }
  if (r) monEcrire(r);
  if (/^a\s/i.test(t) && mon.suiteA && !r.startsWith('?')) monCmd.value = 'a ' + mon.suiteA.toString(16).toUpperCase().padStart(4, '0') + ' ';
});

// ---- assembleur
const asmSource = document.getElementById('asmSource'), asmSortie = document.getElementById('asmSortie');
asmSource.value = [
  '; Exemple : écrire un message avec CHROUT ($FFD2), comme sur le C64.',
  '; Le code va dans la banque 255 de la mémoire étendue, que le BASIC',
  '; n\'utilise pas. Pour le lancer : BANK 255:SYS 32768',
  '',
  'CHROUT  = $FFD2',
  '        * = $8000',
  '        LDX #0',
  'BOUCLE: LDA MESSAGE,X',
  '        BEQ FIN',
  '        JSR CHROUT',
  '        INX',
  '        BNE BOUCLE',
  'FIN:    RTS',
  'MESSAGE: .text "BONJOUR DE L\'ASSEMBLEUR !"',
  '        .byte 13, 0',
  ''].join('\n');
document.getElementById('asmCharger').addEventListener('click', () => {
  const b = Math.max(0, Math.min(255, parseInt(document.getElementById('asmBanque').value, 10) || 0));
  const r = mon.charger(asmSource.value, b);
  if (r.erreurs) { asmSortie.textContent = r.erreurs.join('\n'); return; }
  if (!r.n) { asmSortie.textContent = 'Rien à charger.'; return; }
  const h = v => '$' + v.toString(16).toUpperCase().padStart(4, '0');
  let t = r.n + ' octets chargés de ' + h(r.min) + ' à ' + h(r.max) + '.';
  if (r.min >= 0x8000 && r.min < 0xA000) t += '\nPour lancer : BANK ' + b + ':SYS ' + r.min;
  else t += '\nPour lancer : SYS ' + r.min;
  const syms = Object.keys(r.symboles).filter(k => r.symboles[k] >= 0 && r.symboles[k] < 0x10000).sort((x, y) => r.symboles[x] - r.symboles[y]);
  if (syms.length) t += '\n\nSymboles :\n' + syms.map(k => k.padEnd(12) + h(r.symboles[k])).join('\n');
  asmSortie.textContent = t;
});
const fichierAsm = document.getElementById('fichierAsm');
document.getElementById('asmOuvrir').addEventListener('click', () => fichierAsm.click());
fichierAsm.addEventListener('change', () => { const f = fichierAsm.files[0]; if (f) U.lireTexte(f, t => { asmSource.value = t; }); fichierAsm.value = ''; });
document.getElementById('asmEnregistrer').addEventListener('click', () => U.telecharger('programme.s', asmSource.value, 'text/plain;charset=utf-8'));
// ouvre un source dans l'assembleur (fichier .s ou .asm déposé sur la page)
function ouvrirSource(t) {
  asmSource.value = t;
  if (document.getElementById('pAssembleur').hidden) document.querySelector('[data-panneau=pAssembleur]').click();
}

Object.assign(U, {moniteur: mon, ouvrirSource});
})();
