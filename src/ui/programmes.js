// ui/programmes.js — REBOOT 65 (studio) : fenêtre « Coller un programme »,
// menu des exemples, « Enregistrer en .bas ». © 2026 ENTROPIE, licence MIT.
(function () {
'use strict';
const U = window.R65UI, m = U.m, saisie = U.saisie;

// ---- fenêtre « Coller un programme »
const fen = document.getElementById('fenetre');
const zone = document.getElementById('programme');
const avert = document.getElementById('avert');
const fichier = document.getElementById('fichier');
document.getElementById('coller').addEventListener('click', () => {
  avert.textContent = '';
  fen.showModal();
  zone.focus();
});
document.getElementById('annuler').addEventListener('click', () => { fen.close(); saisie.focus(); });
document.getElementById('ouvrir').addEventListener('click', () => fichier.click());
fichier.addEventListener('change', () => {
  const f = fichier.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    // un .bas peut être en UTF-8 ou en ISO-8859-15 : on essaie UTF-8 d'abord
    const o = new Uint8Array(r.result);
    let t = new TextDecoder('utf-8').decode(o);
    if (t.includes('�')) t = new TextDecoder('iso-8859-15').decode(o);
    zone.value = t; fichier.value = '';
  };
  r.readAsArrayBuffer(f);
});
document.getElementById('taper').addEventListener('click', () => {
  let t = zone.value.replace(/\r\n?/g, '\n');
  if (!t.trim()) { avert.textContent = 'La zone est vide : collez ou tapez un programme.'; return; }
  const longues = t.split('\n').map((l, i) => [i + 1, l.length]).filter(x => x[1] > 80);
  if (longues.length && !avert.dataset.vu) {
    avert.textContent = 'Attention : ' + (longues.length === 1 ? 'la ligne ' + longues[0][0] + ' dépasse'
      : 'les lignes ' + longues.map(x => x[0]).join(', ') + ' dépassent') +
      ' 80 caractères et ' + (longues.length === 1 ? 'sera coupée' : 'seront coupées') +
      ' par le BASIC. Cliquez encore sur « Taper le programme » pour continuer.';
    avert.dataset.vu = '1'; return;
  }
  delete avert.dataset.vu;
  if (!t.endsWith('\n')) t += '\n';
  if (document.getElementById('lancer').checked) t += 'run\n';
  fen.close();
  if (document.getElementById('effacer').checked) {
    m.reset(); U.bus.emit('machine:reset');
    setTimeout(() => U.coller(t), 400);
  } else U.coller(t);
  saisie.focus();
});
zone.addEventListener('input', () => { delete avert.dataset.vu; avert.textContent = ''; });
// ouvre la fenêtre avec un texte (fichier .bas ou .txt déposé sur la page)
function ouvrirCollage(t) { zone.value = t; avert.textContent = ''; fen.showModal(); }

// ---- exemples : la machine redémarre, puis le programme est tapé et lancé
const choix = document.getElementById('exemples');
for (const nom of Object.keys(window.REBOOT65_EXEMPLES || {})) {
  const o = document.createElement('option'); o.value = nom; o.textContent = nom; choix.appendChild(o);
}
choix.addEventListener('change', () => {
  const t = window.REBOOT65_EXEMPLES[choix.value];
  choix.selectedIndex = 0;
  if (!t) return;
  m.reset(); U.bus.emit('machine:reset');
  setTimeout(() => { U.coller(t + (t.endsWith('\n') ? '' : '\n') + 'run\n'); }, 400);
  saisie.focus();
});

// ---- programme en mémoire -> fichier texte .bas (UTF-8)
function telechargerBas(texte, nom) {
  U.telecharger(nom + '.bas', new TextEncoder().encode(texte.replace(/\n/g, '\r\n')), 'text/plain;charset=utf-8');
}
document.getElementById('telechargerBas').addEventListener('click', () => {
  const texte = m.programmeEnTexte();
  if (!texte) { U.informer('Il n\'y a pas de programme en mémoire.'); saisie.focus(); return; }
  const n = prompt('Nom du fichier (sans .bas) :', U.nomPropre(m.nomFichier().replace(/,.*$/, '')).toLowerCase() || 'programme');
  if (n !== null && U.nomPropre(n)) {
    telechargerBas(texte, U.nomPropre(n));
    U.informer(texte.split('\n').length - 1 + ' lignes enregistrées dans ' + U.nomPropre(n) + '.bas');
  }
  saisie.focus();
});

Object.assign(U, {ouvrirCollage, telechargerBas});
})();
