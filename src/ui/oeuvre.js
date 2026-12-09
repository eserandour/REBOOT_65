// ui/oeuvre.js — REBOOT 65 (lecteur) : page d'œuvre publiée, démarrage au premier clic.
// L'œuvre est décrite par window.REBOOT65_OEUVRE (voir ui/publier.js).
// © 2026 ENTROPIE, licence MIT.
(function () {
'use strict';
const U = window.R65UI, m = U.m;
const OE = window.REBOOT65_OEUVRE;
function injecterOeuvre() {
  if (!m.con.edition) { setTimeout(injecterOeuvre, 50); return; }
  const prog = U.base64EnOctets(OE.programme), deb = m.ram[0x28] | m.ram[0x29] << 8;
  m.ram.set(prog, deb);
  const fin = deb + prog.length;
  m.ram[0x2A] = fin & 255; m.ram[0x2B] = fin >> 8;
  if (OE.etendue) m.xram.set(U.base64EnOctets(OE.etendue.donnees), OE.etendue.adresse);
  if (OE.lancer) U.coller('RUN\n');
}
if (OE) {
  document.title = OE.titre;
  if (OE.seul) document.body.classList.add('oeuvre');
  const voile = document.getElementById('voile');
  voile.hidden = false;
  voile.addEventListener('click', () => {
    voile.hidden = true; U.demarrerSon(); m.reset(); U.bus.emit('machine:reset'); injecterOeuvre(); U.saisie.focus();
  });
}
})();
