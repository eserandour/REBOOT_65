// bus.js — REBOOT 65 : bus d'événements commun à la page, au studio et au moteur.
// Un module annonce ce qui a changé (emit) ; les autres s'y abonnent (on), sans
// se connaître. Fonctionne dans le navigateur et avec Node (tests).
// © 2026 ENTROPIE, licence MIT.
//
// Événements de la page (étape 1a) :
//   machine:image    une image de la machine est prête (50 fois par seconde) ;
//                    donnée : {img, pal, n} — l'image (64 000 numéros de couleur),
//                    la palette (768 octets), le numéro d'image. À copier si on la garde.
//   machine:reset    la machine vient d'être réinitialisée
//   etat:repris      un état .r65 vient d'être repris ; donnée : l'en-tête de l'état
//   fichiers:change  un fichier gardé dans le navigateur a été écrit
//   page:prete       tous les modules de la page sont chargés

(function (root) {
'use strict';

class Bus {
  constructor() { this.abonnes = new Map(); }
  // s'abonner ; renvoie la fonction qui désabonne
  on(type, f) {
    if (!this.abonnes.has(type)) this.abonnes.set(type, new Set());
    this.abonnes.get(type).add(f);
    return () => this.off(type, f);
  }
  off(type, f) { const s = this.abonnes.get(type); if (s) s.delete(f); }
  // une seule fois
  once(type, f) { const off = this.on(type, d => { off(); f(d); }); return off; }
  // annoncer : chaque abonné est appelé, dans l'ordre d'abonnement ; une erreur
  // chez l'un n'empêche pas les autres d'être prévenus. Renvoie le nombre d'abonnés.
  emit(type, donnee) {
    const s = this.abonnes.get(type);
    if (!s || !s.size) return 0;
    let n = 0;
    for (const f of Array.from(s)) {
      try { f(donnee); } catch (e) { (typeof console !== 'undefined') && console.error('bus « ' + type + ' » :', e); }
      n++;
    }
    return n;
  }
}

if (typeof module !== 'undefined' && module.exports) module.exports = {Bus};
else root.Bus = Bus;
})(typeof window !== 'undefined' ? window : this);
