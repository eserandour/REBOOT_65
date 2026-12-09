// ui/noyau.js — REBOOT 65 (lecteur) : la machine dans la page, le bus, les outils
// communs à tous les modules de la page, et les fichiers gardés dans le navigateur.
// Les modules de la page partagent l'objet window.R65UI.
// © 2026 ENTROPIE, licence MIT.
(function () {
'use strict';
// copie de la page telle qu'elle est arrivée (pour « Publier ») : aucun module
// n'a encore touché à la page ; les scripts qui suivent celui-ci n'y sont pas
// encore (voir ui/publier.js)
const SOURCE_PAGE = '<!DOCTYPE html>\n' + document.documentElement.outerHTML;
const {Machine} = window.Reboot65;

function base64EnOctets(b64) {
  const s = atob(b64), o = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) o[i] = s.charCodeAt(i);
  return o;
}
function octetsEnBase64(o) {
  let s = ''; for (let i = 0; i < o.length; i++) s += String.fromCharCode(o[i]);
  return btoa(s);
}

const rom = base64EnOctets(window.REBOOT65_ROM);
const m = new Machine(rom, window.Police.construire(false));
window.machine = m;
const bus = new window.Bus();

function telecharger(nom, donnees, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([donnees], {type: type || 'application/octet-stream'}));
  a.download = nom; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
function horodatage() {
  const d = new Date(), z = n => String(n).padStart(2, '0');
  return d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate()) + '-' + z(d.getHours()) + z(d.getMinutes()) + z(d.getSeconds());
}
const infoEtat = document.getElementById('infoEtat');
function informer(t) { infoEtat.textContent = t; clearTimeout(informer.m); informer.m = setTimeout(() => { infoEtat.textContent = ''; }, 6000); }
function nomPropre(t) { return t.normalize('NFC').replace(/[^\p{L}\p{N} ._-]/gu, '').trim(); }
function lireTexte(f, suite) {
  const r = new FileReader();
  r.onload = () => {
    const o = new Uint8Array(r.result);
    let t = new TextDecoder('utf-8').decode(o);
    if (t.includes('�')) t = new TextDecoder('iso-8859-15').decode(o);
    suite(t);
  };
  r.readAsArrayBuffer(f);
}

// ---- fichiers : gardés dans le navigateur (localStorage)
const PREFIXE = 'reboot65:';
// clés : « reboot65:NOM » pour les programmes, « reboot65:seq:NOM » pour les données,
// « reboot65:et:NOM » pour ce qui a été chargé en mémoire étendue (images, sons, fichiers)
const cle = (nom, type) => PREFIXE + (type === 'seq' ? 'seq:' : '') + nom;
const PREFIXE_ET = PREFIXE + 'et:';
function nomsFichiers(type) {
  const l = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k.startsWith(PREFIXE) || k.startsWith(PREFIXE_ET)) continue;
      const r = k.slice(PREFIXE.length), seq = r.startsWith('seq:');
      if (type === undefined || (type === 'seq') === seq) l.push({nom: seq ? r.slice(4) : r, type: seq ? 'seq' : 'prg'});
    }
  } catch (e) {}
  return l.sort((a, b) => a.nom.localeCompare(b.nom));
}
m.stockage = {
  lire(nom, type) {
    try {
      let v = localStorage.getItem(cle(nom, type));
      if (v === null) {                       // sans tenir compte des majuscules
        const k = nomsFichiers(type || 'prg').find(f => f.nom.toUpperCase() === nom.toUpperCase());
        if (k !== undefined) v = localStorage.getItem(cle(k.nom, type));
      }
      return v ? base64EnOctets(v) : null;
    } catch (e) { return null; }
  },
  ecrire(nom, data, type) {
    try { localStorage.setItem(cle(nom, type), octetsEnBase64(data)); setTimeout(() => bus.emit('fichiers:change'), 0); return true; }
    catch (e) { return false; }
  }
};

window.R65UI = {
  SOURCE_PAGE, m, bus,
  ecran: document.getElementById('ecran'),
  saisie: document.getElementById('saisie'),
  base64EnOctets, octetsEnBase64, telecharger, horodatage, informer, nomPropre, lireTexte,
  PREFIXE, PREFIXE_ET, cle, nomsFichiers,
};
})();
