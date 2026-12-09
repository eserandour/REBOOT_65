// ui/entrees.js — REBOOT 65 (lecteur) : clavier, collage, souris et toucher.
// © 2026 ENTROPIE, licence MIT.
(function () {
'use strict';
const U = window.R65UI, m = U.m, ecran = U.ecran, saisie = U.saisie;
const {L, H} = window.Reboot65;

// ---- clavier
const ISO15 = {'€':0xA4,'Š':0xA6,'š':0xA8,'Ž':0xB4,'ž':0xB8,'Œ':0xBC,'œ':0xBD,'Ÿ':0xBE,'π':0xFF};
function codeCaractere(ch) {
  if (ISO15[ch] !== undefined) return ISO15[ch];
  if (ch === '’') return 39;
  if (ch === '«' || ch === '»') return ch.charCodeAt(0);
  const c = ch.charCodeAt(0);
  if (ch.length === 1 && ((c >= 32 && c < 127) || (c >= 160 && c < 256))) return c;
  return -1;
}
const SPECIALES = {
  Enter: 13, Backspace: 20, Insert: 148, ArrowUp: 145, ArrowDown: 17,
  ArrowLeft: 157, ArrowRight: 29, Home: 19,
};
function clavier(e) {
  if (e.key === 'Escape') { m.appuyerStop(); e.preventDefault(); return; }
  if ((e.ctrlKey || e.metaKey) && !e.altKey) {
    if (e.key === 'v' || e.key === 'V') return;    // coller : voir l'événement « paste »
    return;
  }
  if (e.key === 'Home' && e.shiftKey) { m.appuyer(147); e.preventDefault(); return; }
  if (e.key === 'Delete') { m.appuyer(29); m.appuyer(20); e.preventDefault(); return; }
  if (SPECIALES[e.key] !== undefined) { m.appuyer(SPECIALES[e.key]); e.preventDefault(); return; }
  // caractère simple : pris tout de suite (les touches mortes et les
  // compositions passent par l'événement « input » de la zone de saisie)
  if (e.key.length === 1 && !e.isComposing) {
    const c = codeCaractere(e.key);
    if (c >= 0) { m.appuyer(c); e.preventDefault(); }
  }
}
// Les caractères imprimables arrivent par une zone de saisie invisible :
// cela gère les touches mortes (^ ¨), les compositions et le collage.
function texteSaisi() {
  const t = saisie.value; saisie.value = '';
  for (const ch of t) { const c = codeCaractere(ch); if (c >= 0) m.appuyer(c); }
}
saisie.addEventListener('keydown', clavier);
saisie.addEventListener('input', e => { if (!e.isComposing) texteSaisi(); });
saisie.addEventListener('compositionend', texteSaisi);
// tape un texte (un programme entier) comme au clavier
function coller(texte) {
  texte = texte.replace(/\r\n?/g, '\n');
  for (const ch of texte) {
    if (ch === '\n') { m.appuyer(13); continue; }
    if (ch === '\t') { m.appuyer(32); continue; }
    const c = codeCaractere(ch);
    if (c >= 0) m.appuyer(c);
  }
}
saisie.addEventListener('paste', e => {
  coller((e.clipboardData || window.clipboardData).getData('text'));
  e.preventDefault();
});
ecran.addEventListener('mousedown', e => { saisie.focus(); e.preventDefault(); });
saisie.addEventListener('focus', () => ecran.classList.add('actif'));
saisie.addEventListener('blur', () => ecran.classList.remove('actif'));
// tape une commande si le BASIC attend une ligne ; sinon ne fait rien et renvoie false
function taperSiPret(texte) {
  if (m.con.edition) { coller(texte); return true; }
  return false;
}

// ---- souris et toucher : position en pixels de la machine, boutons
function suivreSouris(e) {
  const r = ecran.getBoundingClientRect();
  m.souris.x = Math.max(0, Math.min(L - 1, Math.floor((e.clientX - r.left) / r.width * L)));
  m.souris.y = Math.max(0, Math.min(H - 1, Math.floor((e.clientY - r.top) / r.height * H)));
}
ecran.addEventListener('pointermove', suivreSouris);
ecran.addEventListener('pointerdown', e => {
  suivreSouris(e);
  m.souris.boutons |= e.button === 2 ? 2 : e.button === 1 ? 4 : 1;
  if (e.pointerType !== 'mouse') ecran.setPointerCapture(e.pointerId);
});
window.addEventListener('pointerup', e => { m.souris.boutons &= ~(e.button === 2 ? 2 : e.button === 1 ? 4 : 1); });
ecran.addEventListener('contextmenu', e => e.preventDefault());
ecran.style.touchAction = 'none';

Object.assign(U, {codeCaractere, coller, taperSiPret});
})();
