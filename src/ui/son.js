// ui/son.js — REBOOT 65 (lecteur) : sortie du son dans le navigateur.
// Le navigateur n'autorise le son qu'après un geste (clic, touche).
// © 2026 ENTROPIE, licence MIT.
(function () {
'use strict';
const U = window.R65UI, m = U.m, saisie = U.saisie;

let audio = null, sonCoupe = false, procSon = null;
const boutonSon = document.getElementById('son');
function demarrerSon() {
  if (audio) { if (audio.state === 'suspended') audio.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  audio = new AC();
  const proc = audio.createScriptProcessor(2048, 0, 2);
  proc.onaudioprocess = e => {
    const g = e.outputBuffer.getChannelData(0), d = e.outputBuffer.getChannelData(1);
    if (sonCoupe) { g.fill(0); d.fill(0); return; }
    m.son.generer(g, d, g.length, audio.sampleRate);
  };
  proc.connect(audio.destination);
  procSon = proc;
}
window.addEventListener('mousedown', demarrerSon, true);
window.addEventListener('keydown', demarrerSon, true);
boutonSon.addEventListener('click', () => {
  sonCoupe = !sonCoupe;
  boutonSon.textContent = sonCoupe ? 'Son : coupé' : 'Son : activé';
  saisie.focus();
});

// le contexte audio et le nœud qui produit le son (null tant que le son n'a pas démarré)
U.demarrerSon = demarrerSon;
U.sortieSon = () => ({audio, proc: procSon});
})();
