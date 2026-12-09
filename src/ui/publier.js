// ui/publier.js — REBOOT 65 (studio) : publier une œuvre.
// La page publiée est le lecteur : la page actuelle sans ce qui sert seulement
// au studio (scripts marqués data-r65="studio", éléments marqués data-studio).
// © 2026 ENTROPIE, licence MIT.
(function () {
'use strict';
const U = window.R65UI, m = U.m;

// la page du lecteur, à partir de la page telle qu'elle est arrivée ;
// oeuvre : l'objet placé dans window.REBOOT65_OEUVRE (ou rien)
function pageLecteur(titre, oeuvre) {
  // U.SOURCE_PAGE est la page copiée par ui/noyau.js, avant toute modification ;
  // elle s'arrête aux scripts déjà lus à ce moment-là. Les scripts du lecteur
  // sont donc repris ici, tous et dans l'ordre, dans la page chargée (le texte
  // d'un script ne change pas quand il s'exécute).
  const doc = new DOMParser().parseFromString(U.SOURCE_PAGE, 'text/html');
  doc.querySelectorAll('[data-studio], script[data-r65], script#oeuvre').forEach(e => e.remove());
  for (const s of document.querySelectorAll('script[data-r65="lecteur"]')) {
    const c = doc.createElement('script');
    c.setAttribute('data-r65', 'lecteur');
    c.textContent = s.textContent;
    doc.body.appendChild(c);
  }
  doc.title = titre;
  if (oeuvre) {
    const s = doc.createElement('script');
    s.id = 'oeuvre';
    s.textContent = 'window.REBOOT65_OEUVRE = ' + JSON.stringify(oeuvre).replace(/</g, '\\u003c') + ';';
    doc.body.insertBefore(s, doc.body.firstChild);
  }
  return '<!DOCTYPE html>\n' + doc.documentElement.outerHTML;
}

const fenPub = document.getElementById('fenPublier');
document.getElementById('publier').addEventListener('click', () => {
  const deb = m.ram[0x28] | m.ram[0x29] << 8, fin = m.ram[0x2A] | m.ram[0x2B] << 8;
  let der = m.xram.length - 1; while (der >= 0 && m.xram[der] === 0) der--;
  document.getElementById('pubEtendue').checked = der >= 0;
  document.getElementById('pubEtDebut').value = 0;
  document.getElementById('pubEtLong').value = der + 1;
  document.getElementById('pubInfo').textContent = 'Programme en mémoire : ' + Math.max(0, fin - deb - 2) + ' octets.' +
    (der >= 0 ? ' Mémoire étendue utilisée : ' + (der + 1) + ' octets (images, sons, code).' : '');
  fenPub.showModal();
});
document.getElementById('pubAnnuler').addEventListener('click', () => fenPub.close());
document.getElementById('pubCreer').addEventListener('click', () => {
  const deb = m.ram[0x28] | m.ram[0x29] << 8, fin = m.ram[0x2A] | m.ram[0x2B] << 8;
  const titre = document.getElementById('pubTitre').value.trim() || 'REBOOT 65';
  const oeuvre = {
    titre, lancer: document.getElementById('pubLancer').checked, seul: document.getElementById('pubSeul').checked,
    debut: deb, programme: U.octetsEnBase64(m.ram.slice(deb, fin))
  };
  if (document.getElementById('pubEtendue').checked) {
    const a = Math.max(0, Math.min(0x1FFFFF, parseInt(document.getElementById('pubEtDebut').value, 10) || 0));
    const n = Math.max(0, Math.min(0x200000 - a, parseInt(document.getElementById('pubEtLong').value, 10) || 0));
    oeuvre.etendue = {adresse: a, donnees: U.octetsEnBase64(m.xram.slice(a, a + n))};
  }
  const page = pageLecteur(titre, oeuvre);
  const nom = titre.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 _.-]/g, '').trim().replace(/\s+/g, '-') || 'oeuvre';
  U.telecharger(nom + '.html', page, 'text/html;charset=utf-8');
  fenPub.close();
});

U.pageLecteur = pageLecteur;
})();
