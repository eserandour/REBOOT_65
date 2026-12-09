// ui/etat.js — REBOOT 65 (lecteur) : sauver l'état de la machine, reprendre un état.
// © 2026 ENTROPIE, licence MIT.
(function () {
'use strict';
const U = window.R65UI, m = U.m, saisie = U.saisie;

async function compresser(o) {
  if (!window.CompressionStream) return o;
  const flux = new Blob([o]).stream().pipeThrough(new CompressionStream('gzip'));
  return new Uint8Array(await new Response(flux).arrayBuffer());
}
async function decompresser(o) {
  if (o[0] !== 0x1F || o[1] !== 0x8B) return o;
  if (!window.DecompressionStream) throw new Error('Ce navigateur ne sait pas décompresser cet état.');
  const flux = new Blob([o]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(flux).arrayBuffer());
}
document.getElementById('sauverEtat').addEventListener('click', async () => {
  const brut = m.sauverEtat({version: (document.querySelector('.version') || {textContent: ''}).textContent.replace('Version ', ''), date: new Date().toISOString()});
  const o = await compresser(brut);
  U.telecharger('reboot65-etat-' + U.horodatage() + '.r65', o);
  U.informer('État enregistré (' + Math.round(o.length / 1024) + ' Ko).');
  saisie.focus();
});
async function reprendreEtat(f) {
  try {
    const o = await decompresser(new Uint8Array(await f.arrayBuffer()));
    const e = window.Reboot65.Machine.enteteEtat(o);
    if (!e) throw new Error('« ' + f.name + ' » n\'est pas un état de REBOOT 65.');
    if (!m.memeROM(e) && !confirm('Cet état a été enregistré avec une autre version de REBOOT 65' +
        (e.info && e.info.version ? ' (' + e.info.version + ')' : '') + '. La ROM a changé : le programme en cours peut ne pas reprendre correctement. Continuer ?')) return;
    m.chargerEtat(o);
    U.informer('État repris : ' + f.name);
    U.bus.emit('etat:repris', e);
  } catch (x) { alert(x.message); }
  saisie.focus();
}
const fichierEtat = document.getElementById('fichierEtat');
document.getElementById('reprendreEtat').addEventListener('click', () => fichierEtat.click());
fichierEtat.addEventListener('change', () => { if (fichierEtat.files[0]) reprendreEtat(fichierEtat.files[0]); fichierEtat.value = ''; });

Object.assign(U, {compresser, decompresser, reprendreEtat});
})();
