// ui/demarrage.js — REBOOT 65 (lecteur) : dernier module chargé. Bouton
// Réinitialiser, boucle d'exécution, démarrage de la machine.
// © 2026 ENTROPIE, licence MIT.
(function () {
'use strict';
const U = window.R65UI, m = U.m, saisie = U.saisie;

document.getElementById('reinit').addEventListener('click', () => { m.reset(); U.bus.emit('machine:reset'); saisie.focus(); });

// Le temps de la machine avance du temps écoulé dans le navigateur
// (au plus 100 ms d'un coup : si la page a été suspendue, la machine ne rattrape pas).
let avant = performance.now();
function boucle(t) {
  let dt = t - avant; avant = t;
  if (dt > 100) dt = 100;
  if (dt > 0) m.executer(Math.round(8000 * dt));
  U.dessiner();
  requestAnimationFrame(boucle);
}
m.reset();
U.bus.emit('page:prete');
saisie.focus();
requestAnimationFrame(boucle);
})();
