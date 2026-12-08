// ui.js — REBOOT 65 : affichage, clavier et fichiers dans le navigateur.
// © 2026 ENTROPIE, licence MIT.
(function () {
'use strict';
// copie de la page telle qu'elle est arrivée (pour « Publier »)
const SOURCE_PAGE = '<!DOCTYPE html>\n' + document.documentElement.outerHTML;
const {Machine, L, H, PAGE, ECART_PAGE, COLS} = window.Reboot65;

const ecran = document.getElementById('ecran');
// L'image de 320 × 200 (16/10, pixels carrés, comme sur un écran plat
// d'aujourd'hui) est agrandie 6 fois (1920 × 1200), puis mise à la taille
// de la fenêtre : toutes les lignes de pixels gardent la même épaisseur.
const ctx = ecran.getContext('2d');
const tampon = document.createElement('canvas'); tampon.width = L; tampon.height = H;
const ctxT = tampon.getContext('2d');
const image = ctxT.createImageData(L, H);
const pixels = new Uint32Array(image.data.buffer);
const pal32 = new Uint32Array(256);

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
    try { localStorage.setItem(cle(nom, type), octetsEnBase64(data)); setTimeout(listerFichiers, 0); return true; }
    catch (e) { return false; }
  }
};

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
const saisie = document.getElementById('saisie');
function texteSaisi() {
  const t = saisie.value; saisie.value = '';
  for (const ch of t) { const c = codeCaractere(ch); if (c >= 0) m.appuyer(c); }
}
saisie.addEventListener('keydown', clavier);
saisie.addEventListener('input', e => { if (!e.isComposing) texteSaisi(); });
saisie.addEventListener('compositionend', texteSaisi);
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

// ---- boutons
document.getElementById('reinit').addEventListener('click', () => { m.reset(); saisie.focus(); });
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
    if (t.includes('\uFFFD')) t = new TextDecoder('iso-8859-15').decode(o);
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
    m.reset();
    setTimeout(() => coller(t), 400);
  } else coller(t);
  saisie.focus();
});
zone.addEventListener('input', () => { delete avert.dataset.vu; avert.textContent = ''; });

// ---- exemples : la machine redémarre, puis le programme est tapé et lancé
const choix = document.getElementById('exemples');
for (const nom of Object.keys(window.REBOOT65_EXEMPLES || {})) {
  const o = document.createElement('option'); o.value = nom; o.textContent = nom; choix.appendChild(o);
}
choix.addEventListener('change', () => {
  const t = window.REBOOT65_EXEMPLES[choix.value];
  choix.selectedIndex = 0;
  if (!t) return;
  m.reset();
  setTimeout(() => { coller(t + (t.endsWith('\n') ? '' : '\n') + 'run\n'); }, 400);
  saisie.focus();
});

// ---- son : le navigateur n'autorise le son qu'après un geste (clic, touche)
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


// ---- état de la machine : sauver, reprendre
const infoEtat = document.getElementById('infoEtat');
function horodatage() {
  const d = new Date(), z = n => String(n).padStart(2, '0');
  return d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate()) + '-' + z(d.getHours()) + z(d.getMinutes()) + z(d.getSeconds());
}
function informer(t) { infoEtat.textContent = t; clearTimeout(informer.m); informer.m = setTimeout(() => { infoEtat.textContent = ''; }, 6000); }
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
  telecharger('reboot65-etat-' + horodatage() + '.r65', o);
  informer('État enregistré (' + Math.round(o.length / 1024) + ' Ko).');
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
    informer('État repris : ' + f.name);
  } catch (x) { alert(x.message); }
  saisie.focus();
}
const fichierEtat = document.getElementById('fichierEtat');
document.getElementById('reprendreEtat').addEventListener('click', () => fichierEtat.click());
fichierEtat.addEventListener('change', () => { if (fichierEtat.files[0]) reprendreEtat(fichierEtat.files[0]); fichierEtat.value = ''; });

// ---- programme en mémoire -> fichier texte .bas (UTF-8)
function nomPropre(t) { return t.normalize('NFC').replace(/[^\p{L}\p{N} ._-]/gu, '').trim(); }
function telechargerBas(texte, nom) {
  telecharger(nom + '.bas', new TextEncoder().encode(texte.replace(/\n/g, '\r\n')), 'text/plain;charset=utf-8');
}
document.getElementById('telechargerBas').addEventListener('click', () => {
  const texte = m.programmeEnTexte();
  if (!texte) { informer('Il n\'y a pas de programme en mémoire.'); saisie.focus(); return; }
  const n = prompt('Nom du fichier (sans .bas) :', nomPropre(m.nomFichier().replace(/,.*$/, '')).toLowerCase() || 'programme');
  if (n !== null && nomPropre(n)) {
    telechargerBas(texte, nomPropre(n));
    informer(texte.split('\n').length - 1 + ' lignes enregistrées dans ' + nomPropre(n) + '.bas');
  }
  saisie.focus();
});

// ---- vidéo : l'écran (1280 × 800, 16/10, 50 images par seconde) et le son
const boutonVideo = document.getElementById('video');
let video = null, toileVideo = null;
function formatVideo() {
  // MP4 (H.264 + AAC) si le navigateur sait le faire : il se lit partout ; sinon WebM
  const essais = ['video/mp4;codecs=avc1.640033,mp4a.40.2', 'video/mp4;codecs=avc1.640033,opus', 'video/mp4;codecs=avc1',
    'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];
  return essais.find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';
}
function arreterVideo() { if (video && video.rec.state !== 'inactive') video.rec.stop(); }
boutonVideo.addEventListener('click', () => {
  if (video) { arreterVideo(); saisie.focus(); return; }
  if (!window.MediaRecorder || !ecran.captureStream) { alert('Ce navigateur ne sait pas enregistrer de vidéo.'); return; }
  demarrerSon();
  // la vidéo est filmée sur une toile à part de 1280 × 800, où chaque image
  // est recopiée agrandie exactement 4 fois (voir dessiner)
  const toile = document.createElement('canvas'); toile.width = L * 4; toile.height = H * 4;
  toileVideo = toile;
  // la toile reçoit une image de la machine toutes les 20 ms (voir imageVideo) ;
  // le navigateur la filme à chaque changement, jusqu'à 50 fois par seconde.
  // (captureStream(0) avec requestFrame ne marche pas partout : Firefox ne
  // filme pas une toile qui n'est pas dans la page.)
  const flux = toile.captureStream(50);
  fileVideo.length = 0; derniereV = null;
  let sortieSon = null;
  if (audio && procSon) {
    sortieSon = audio.createMediaStreamDestination();
    procSon.connect(sortieSon);
    for (const p of sortieSon.stream.getAudioTracks()) flux.addTrack(p);
  }
  const type = formatVideo();
  const rec = new MediaRecorder(flux, Object.assign({videoBitsPerSecond: 8000000, audioBitsPerSecond: 192000}, type ? {mimeType: type} : {}));
  const morceaux = [], debut = performance.now();
  rec.ondataavailable = e => { if (e.data.size) morceaux.push(e.data); };
  rec.onstop = () => {
    clearInterval(video.minuteur); clearInterval(video.cadence);
    if (sortieSon) try { procSon.disconnect(sortieSon); } catch (x) {}
    flux.getTracks().forEach(p => p.stop());
    const t = rec.mimeType || type || 'video/webm';
    const ext = /mp4/.test(t) ? 'mp4' : 'webm';
    const blob = new Blob(morceaux, {type: t});
    telecharger('reboot65-video-' + horodatage() + '.' + ext, blob, t);
    informer('Vidéo enregistrée (' + ext.toUpperCase() + ', ' + Math.round(blob.size / 1048576 * 10) / 10 + ' Mo).');
    boutonVideo.textContent = 'Enregistrer une vidéo';
    toileVideo = null;
    boutonVideo.classList.remove('enregistre');
    video = null;
  };
  rec.start(1000);
  video = {rec, cadence: setInterval(imageVideo, 20), minuteur: setInterval(() => {
    const s = Math.floor((performance.now() - debut) / 1000);
    boutonVideo.textContent = '■ Arrêter la vidéo (' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + ')';
  }, 250)};
  boutonVideo.textContent = '■ Arrêter la vidéo (0:00)';
  boutonVideo.classList.add('enregistre');
  saisie.focus();
});

// ---- panneaux (moniteur, assembleur, fichiers)
const mon = new window.Moniteur(m);
document.querySelectorAll('button.onglet').forEach(b => b.addEventListener('click', () => {
  const p = document.getElementById(b.dataset.panneau), ouvrir = p.hidden;
  document.querySelectorAll('.panneau').forEach(x => x.hidden = true);
  document.querySelectorAll('button.onglet').forEach(x => x.classList.remove('ouvert'));
  if (ouvrir) {
    p.hidden = false; b.classList.add('ouvert');
    if (p.id === 'pMoniteur') document.getElementById('monCmd').focus();
    if (p.id === 'pFichiers') listerFichiers();
  }
}));
function telecharger(nom, donnees, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([donnees], {type: type || 'application/octet-stream'}));
  a.download = nom; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
function taperSiPret(texte) {
  if (m.con.edition) { coller(texte); return true; }
  return false;
}

// moniteur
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
    else r = taperSiPret('SYS ' + a + '\n') ? 'SYS ' + a + ' tapé dans le BASIC' : '? le BASIC n\'attend pas de commande (programme en cours ?)';
  }
  if (r) monEcrire(r);
  if (/^a\s/i.test(t) && mon.suiteA && !r.startsWith('?')) monCmd.value = 'a ' + mon.suiteA.toString(16).toUpperCase().padStart(4, '0') + ' ';
});

// assembleur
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
fichierAsm.addEventListener('change', () => { const f = fichierAsm.files[0]; if (f) lireTexte(f, t => { asmSource.value = t; }); fichierAsm.value = ''; });
document.getElementById('asmEnregistrer').addEventListener('click', () => telecharger('programme.s', asmSource.value, 'text/plain;charset=utf-8'));

// fichiers
// ---- ce qui a été chargé en mémoire étendue : images, sons, fichiers.
// Gardé dans le navigateur (comme les programmes) pour pouvoir le remettre en
// mémoire après un rechargement de la page ; sinon, seulement pour la séance.
const etendueSeance = new Map();
const etendue = {
  liste() {
    const l = new Map(etendueSeance);
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k.startsWith(PREFIXE_ET)) { try { const e = JSON.parse(localStorage.getItem(k)); e.garde = true; l.set(e.nom, e); } catch (x) {} }
      }
    } catch (x) {}
    return [...l.values()].sort((a, b) => a.adresse - b.adresse || a.nom.localeCompare(b.nom));
  },
  ajouter(e, octets) {
    const v = Object.assign({}, e, {donnees: octetsEnBase64(octets)});
    // un nouveau chargement remplace ce qui occupait la même zone
    for (const x of this.liste()) if (x.nom !== e.nom && x.adresse < e.adresse + octets.length && e.adresse < x.adresse + x.taille) this.supprimer(x.nom);
    let garde = false;
    try { localStorage.setItem(PREFIXE_ET + e.nom, JSON.stringify(v)); garde = true; etendueSeance.delete(e.nom); } catch (x) {}
    if (!garde) etendueSeance.set(e.nom, Object.assign(v, {garde: false}));
    listerFichiers();
    return garde;
  },
  supprimer(nom) {
    etendueSeance.delete(nom);
    try { localStorage.removeItem(PREFIXE_ET + nom); } catch (x) {}
  },
  remettre(e) { const o = base64EnOctets(e.donnees); m.xram.set(o.subarray(0, Math.max(0, 0x200000 - e.adresse)), e.adresse); return o; }
};
function wav8(octets, freq) {
  const o = new Uint8Array(44 + octets.length), d = new DataView(o.buffer);
  const t = (p, x) => { for (let i = 0; i < 4; i++) o[p + i] = x.charCodeAt(i); };
  t(0, 'RIFF'); d.setUint32(4, 36 + octets.length, true); t(8, 'WAVE'); t(12, 'fmt ');
  d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true);
  d.setUint32(24, freq, true); d.setUint32(28, freq, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true);
  t(36, 'data'); d.setUint32(40, octets.length, true); o.set(octets, 44);
  return o;
}
function telechargerImage(e) {
  const o = base64EnOctets(e.donnees), c = document.createElement('canvas'); c.width = 320; c.height = 200;
  const g = c.getContext('2d'), id = g.createImageData(320, 200);
  for (let i = 0; i < 64000; i++) { const p = o[768 + i] * 3;
    id.data[i*4] = o[p]; id.data[i*4+1] = o[p+1]; id.data[i*4+2] = o[p+2]; id.data[i*4+3] = 255; }
  g.putImageData(id, 0, 0);
  c.toBlob(b => telecharger(nomPropre(e.nom) + '.png', b, 'image/png'), 'image/png');
}
function lignesEtendue(t) {
  const liste = etendue.liste();
  if (!liste.length) return;
  const titre = document.createElement('tr');
  titre.innerHTML = '<td colspan="3" class="aide" style="padding-top:10px"><b>En mémoire étendue</b> (images, sons, fichiers chargés)</td>';
  t.appendChild(titre);
  for (const e of liste) {
    const tr = document.createElement('tr');
    tr.innerHTML = '<td><code></code></td><td class="aide"></td><td></td>';
    tr.children[0].firstChild.textContent = e.nom;
    const bouton = (texte, f) => { const b = document.createElement('button'); b.textContent = texte; b.onclick = f; return b; };
    const commande = c => { etendue.remettre(e); if (!taperSiPret(c + '\n')) alert('Remis en mémoire étendue. Le BASIC n\'attend pas de commande : tapez ' + c + '.'); saisie.focus(); };
    const boutons = [];
    let desc;
    if (e.genre === 'image') {
      desc = 'image 320 × 200, emplacement ' + e.n;
      boutons.push(bouton('SHOW ' + e.n, () => commande('SHOW ' + e.n)), ' ', bouton('Télécharger .png', () => telechargerImage(e)));
    } else if (e.genre === 'son') {
      const c = 'SAMPLE ' + e.adresse + ',' + e.taille + ',' + e.freq;
      desc = 'son, ' + (e.taille / e.freq).toFixed(2) + ' s à ' + e.freq + ' Hz, adresse ' + e.adresse;
      boutons.push(bouton('Écouter', () => commande(c)), ' ', bouton('Télécharger .wav', () => telecharger(nomPropre(e.nom) + '.wav', wav8(base64EnOctets(e.donnees), e.freq), 'audio/wav')));
    } else {
      desc = e.taille + ' octets, adresse ' + e.adresse + ' (banque ' + (e.adresse >> 13) + ')';
      boutons.push(bouton('Remettre en mémoire', () => { etendue.remettre(e); saisie.focus(); }), ' ',
        bouton('Télécharger', () => telecharger(e.fichier || nomPropre(e.nom), base64EnOctets(e.donnees))));
    }
    if (!e.garde) desc += ' — trop gros pour être gardé dans le navigateur : perdu en fermant la page';
    tr.children[1].textContent = desc;
    boutons.push(' ', bouton('Supprimer', () => { if (confirm('Retirer « ' + e.nom + ' » de la liste ? (La mémoire étendue n\'est pas effacée.)')) { etendue.supprimer(e.nom); listerFichiers(); } }));
    tr.children[2].append(...boutons);
    t.appendChild(tr);
  }
}

function listerFichiers() {
  const t = document.getElementById('listeFichiers'); t.innerHTML = '';
  const noms = nomsFichiers();
  if (!noms.length && !etendue.liste().length) { t.innerHTML = '<tr><td class="aide">Aucun fichier pour l\'instant.</td></tr>'; return; }
  for (const {nom: n, type} of noms) {
    const d = m.stockage.lire(n, type);
    const tr = document.createElement('tr');
    tr.innerHTML = '<td><code></code></td><td class="aide"></td><td></td>';
    tr.children[0].firstChild.textContent = n;
    if (type === 'prg') {
      const adr = d && d.length >= 2 ? '$' + (d[0] | d[1] << 8).toString(16).toUpperCase().padStart(4, '0') : '';
      tr.children[1].textContent = 'programme, ' + (d ? d.length - 2 : 0) + ' octets, ' + adr;
    } else tr.children[1].textContent = 'données, ' + (d ? d.length : 0) + ' octets';
    const boutons = [];
    if (type === 'prg') {
      const bLoad = document.createElement('button'); bLoad.textContent = 'LOAD';
      bLoad.onclick = () => { if (!taperSiPret('LOAD "' + n + '"\n')) alert('Le BASIC n\'attend pas de commande.'); saisie.focus(); };
      boutons.push(bLoad, ' ');
    }
    const ext = type === 'prg' ? '.prg' : '.seq';
    const bDl = document.createElement('button'); bDl.textContent = 'Télécharger ' + ext;
    bDl.onclick = () => telecharger(n + ext, m.stockage.lire(n, type));
    const bSup = document.createElement('button'); bSup.textContent = 'Supprimer';
    bSup.onclick = () => { if (confirm('Supprimer « ' + n + ' » ?')) { try { localStorage.removeItem(cle(n, type)); } catch (e) {} listerFichiers(); } };
    boutons.push(bDl, ' ');
    if (type === 'prg') {
      const d = m.stockage.lire(n, type);
      if (d && d.length > 2 && [0x0401, 0x0801].includes(d[0] | d[1] << 8)) {   // programme BASIC (REBOOT 65 ou C64)
        const bBas = document.createElement('button'); bBas.textContent = 'Télécharger .bas';
        bBas.onclick = () => telechargerBas(m.listerBASIC(m.stockage.lire(n, type).subarray(2)), nomPropre(n) || 'programme');
        boutons.push(bBas, ' ');
      }
    }
    boutons.push(bSup);
    tr.children[2].append(...boutons);
    t.appendChild(tr);
  }
  lignesEtendue(t);
}
const fichierImport = document.getElementById('fichierImport');
document.getElementById('importer').addEventListener('click', () => fichierImport.click());
fichierImport.addEventListener('change', () => { for (const f of fichierImport.files) recevoirFichier(f); fichierImport.value = ''; });
window.addEventListener('dragover', e => e.preventDefault());
window.addEventListener('drop', e => { e.preventDefault(); for (const f of e.dataTransfer.files) recevoirFichier(f); });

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
function recevoirFichier(f) {
  const ext = (f.name.match(/\.([^.]+)$/) || ['', ''])[1].toLowerCase();
  const base = f.name.replace(/\.[^.]+$/, '');
  if (ext === 'r65') { reprendreEtat(f); return; }
  if (ext === 'prg') {
    const r = new FileReader();
    r.onload = () => {
      const d = new Uint8Array(r.result);
      m.stockage.ecrire(base, d);
      listerFichiers();
      if (!taperSiPret('LOAD "' + base + '"\n')) alert('« ' + base + ' » est rangé dans les fichiers : tapez LOAD "' + base + '".');
      saisie.focus();
    };
    r.readAsArrayBuffer(f);
  } else if (ext === 'seq') {
    const r = new FileReader();
    r.onload = () => { m.stockage.ecrire(base, new Uint8Array(r.result), 'seq'); listerFichiers();
      alert('Fichier de données « ' + base + ' » rangé : OPEN 1,8,2,"' + base + '" pour le lire.'); };
    r.readAsArrayBuffer(f);
  } else if (ext === 'bas' || ext === 'txt') {
    lireTexte(f, t => { zone.value = t; avert.textContent = ''; fen.showModal(); });
  } else if (ext === 's' || ext === 'asm') {
    lireTexte(f, t => { asmSource.value = t; if (document.getElementById('pAssembleur').hidden) document.querySelector('[data-panneau=pAssembleur]').click(); });
  } else if (/^(png|jpe?g|gif|webp|bmp|avif)$/.test(ext)) ouvrirImage(f);
  else ouvrirEtendue(f, /^(wav|mp3|ogg|oga|flac|aif|aiff|m4a)$/.test(ext));
}

// images : 320 × 200, 256 couleurs, dans l'emplacement n (adresse n × 65536)
const fenIm = document.getElementById('fenImage');
let imageSource = null, imageNom = '';
function ouvrirImage(f) {
  const url = URL.createObjectURL(f);
  const img = new Image();
  img.onload = () => {
    imageSource = img; imageNom = f.name.replace(/\.[^.]+$/, '');
    document.getElementById('imNom').textContent = f.name + ' (' + img.naturalWidth + ' × ' + img.naturalHeight + ' pixels)';
    document.getElementById('imResultat').textContent = '';
    apercu(false);
    fenIm.showModal();
  };
  img.onerror = () => alert('Cette image n\'a pas pu être lue par le navigateur.');
  img.src = url;
}
function imageRVBA() {
  const c = document.createElement('canvas'); c.width = 320; c.height = 200;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 320, 200);
  g.imageSmoothingQuality = 'high';
  const w = imageSource.naturalWidth, h = imageSource.naturalHeight;
  const remplir = document.querySelector('input[name=imCadre]:checked').value === 'remplir';
  // pixels carrés : l'image garde ses proportions dans le cadre 320 × 200 (16/10)
  const k = remplir ? Math.max(320 / w, 200 / h) : Math.min(320 / w, 200 / h);
  const dw = w * k, dh = h * k;
  g.drawImage(imageSource, (320 - dw) / 2, (200 - dh) / 2, dw, dh);
  return g.getImageData(0, 0, 320, 200).data;
}
function apercu(converti) {
  const c = document.getElementById('imApercu').getContext('2d');
  if (!converti) { const d = imageRVBA(); const id = c.createImageData(320, 200); id.data.set(d); c.putImageData(id, 0, 0); return; }
  const id = c.createImageData(320, 200);
  for (let i = 0; i < 64000; i++) { const p = converti.pixels[i] * 3;
    id.data[i*4] = converti.palette[p]; id.data[i*4+1] = converti.palette[p+1]; id.data[i*4+2] = converti.palette[p+2]; id.data[i*4+3] = 255; }
  c.putImageData(id, 0, 0);
}
document.querySelectorAll('input[name=imCadre]').forEach(r => r.addEventListener('change', () => imageSource && apercu(false)));
document.getElementById('imFermer').addEventListener('click', () => { fenIm.close(); saisie.focus(); });
document.getElementById('imCharger').addEventListener('click', () => {
  const n = Math.max(0, Math.min(31, parseInt(document.getElementById('imNum').value, 10) || 0));
  const res = document.getElementById('imResultat');
  res.textContent = 'Conversion…';
  setTimeout(() => {
    const r = window.Images.convertir(imageRVBA(), document.getElementById('imTrame').checked, window.Reboot65.palettePrincipale());
    const a = n * 65536;
    m.xram.set(r.palette, a); m.xram.set(r.pixels, a + 768);
    const tout = new Uint8Array(64768); tout.set(r.palette, 0); tout.set(r.pixels, 768);
    etendue.ajouter({nom: imageNom || 'image ' + n, genre: 'image', n, adresse: a, taille: tout.length}, tout);
    apercu(r);
    res.textContent = 'Image rangée dans l\'emplacement ' + n + ' (mémoire étendue ' + a + ' à ' + (a + 64767) + ').\n' +
      'Pour l\'afficher : SHOW ' + n + '.  Pour la publier, incluez la mémoire étendue à partir de ' + a + ' sur 64768 octets.';
    document.getElementById('imNum').value = Math.min(31, n + 1);
  }, 20);
});

// mémoire étendue : son ou fichier binaire
const fenEt = document.getElementById('fenEtendue');
let fichierEt = null, estSon = false;
function ouvrirEtendue(f, son) {
  fichierEt = f; estSon = son;
  document.getElementById('etNom').textContent = f.name + ' (' + f.size + ' octets)';
  document.getElementById('etSon').hidden = !son;
  document.getElementById('etResultat').textContent = '';
  fenEt.showModal();
}
document.getElementById('etFermer').addEventListener('click', () => { fenEt.close(); saisie.focus(); });
document.getElementById('etCharger').addEventListener('click', () => {
  const res = document.getElementById('etResultat');
  const adr = Math.max(0, Math.min(0x1FFFFF, parseInt(document.getElementById('etAdresse').value, 10) || 0));
  const r = new FileReader();
  r.onload = async () => {
    let octets;
    const freq = parseInt(document.getElementById('etFreq').value, 10);
    if (estSon) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        const ac = audio || new AC();
        const buf = await ac.decodeAudioData(r.result.slice(0));
        const n = Math.ceil(buf.duration * freq);
        const off = new OfflineAudioContext(1, n, freq);
        const src = off.createBufferSource(); src.buffer = buf; src.connect(off.destination); src.start();
        const rendu = await off.startRendering();
        const d = rendu.getChannelData(0);
        octets = new Uint8Array(n);
        for (let i = 0; i < n; i++) octets[i] = Math.max(0, Math.min(255, Math.round(d[i] * 127 + 128)));
      } catch (e) { res.textContent = 'Ce son n\'a pas pu être lu par le navigateur.'; return; }
    } else octets = new Uint8Array(r.result);
    const place = 0x200000 - adr;
    if (octets.length > place) { octets = octets.slice(0, place); }
    m.xram.set(octets, adr);
    etendue.ajouter({nom: fichierEt.name.replace(/\.[^.]+$/, ''), fichier: fichierEt.name, genre: estSon ? 'son' : 'binaire', adresse: adr, taille: octets.length, freq}, octets);
    res.textContent = octets.length + ' octets chargés aux adresses ' + adr + ' à ' + (adr + octets.length - 1) + '.' +
      (estSon ? '\nPour l\'écouter : SAMPLE ' + adr + ',' + octets.length + ',' + freq + '  (durée ' + (octets.length / freq).toFixed(2) + ' s)' :
                '\nBanque ' + (adr >> 13) + ', adresse $' + (0x8000 + (adr & 0x1FFF)).toString(16).toUpperCase() + ' dans la fenêtre.');
    document.getElementById('etAdresse').value = adr + octets.length;
  };
  r.readAsArrayBuffer(fichierEt);
});

// publier : une page autonome avec le programme en mémoire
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
    debut: deb, programme: octetsEnBase64(m.ram.slice(deb, fin))
  };
  if (document.getElementById('pubEtendue').checked) {
    const a = Math.max(0, Math.min(0x1FFFFF, parseInt(document.getElementById('pubEtDebut').value, 10) || 0));
    const n = Math.max(0, Math.min(0x200000 - a, parseInt(document.getElementById('pubEtLong').value, 10) || 0));
    oeuvre.etendue = {adresse: a, donnees: octetsEnBase64(m.xram.slice(a, a + n))};
  }
  // (les balises sont coupées en morceaux pour ne pas apparaître telles quelles dans ce script)
  const OUV = '<scr' + 'ipt id="oeu' + 'vre">', FERM = '</scr' + 'ipt>';
  let page = SOURCE_PAGE;
  const i0 = page.indexOf(OUV);
  if (i0 >= 0) page = page.slice(0, i0) + page.slice(page.indexOf(FERM, i0) + FERM.length);
  const esc = t => t.replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  page = page.replace(/<title>[\s\S]*?<\/title>/, '<title>' + esc(titre) + '</title>');
  page = page.replace(/<body([^>]*)>/, (t) => t + '\n' + OUV + 'window.REBOOT65_OEUVRE = ' + JSON.stringify(oeuvre).replace(/</g, '\\u003c') + ';' + FERM);
  const nom = titre.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 _.-]/g, '').trim().replace(/\s+/g, '-') || 'oeuvre';
  telecharger(nom + '.html', page, 'text/html;charset=utf-8');
  fenPub.close();
});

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

// ---- affichage
// L'image est prise au début de chaque image de la machine (50 par seconde),
// comme le ferait un vrai écran au retour de trame : on ne montre jamais un
// dessin à moitié fait, et chaque image de la machine compte une fois.
const vue = {img: new Uint8Array(PAGE), pal: new Uint8Array(768), n: 0};
const fileVideo = [];                         // images en attente pour la vidéo
m.surImage = () => {
  vue.img.set(m.imageAffichee()); vue.pal.set(m.palette); vue.n++;
  if (toileVideo) {
    if (fileVideo.length > 5) fileVideo.shift();   // retard trop grand : on rattrape
    fileVideo.push({img: vue.img.slice(), pal: vue.pal.slice()});
  }
};
// convertit une image (numéros de couleur + palette) en pixels, avec le curseur
function rendre(img, pal, dest, curseur) {
  for (let i = 0; i < 256; i++) pal32[i] = 0xFF000000 | (pal[i*3+2] << 16) | (pal[i*3+1] << 8) | pal[i*3];
  for (let i = 0; i < PAGE; i++) dest[i] = pal32[img[i]];
  const con = m.con;
  if (curseur && !m.volet.actif && (con.edition || con.curseurVisible) && (Math.floor(performance.now() / 400) & 1) === 0 && m.pageVue === m.pageDessin) {
    const k = con.row * COLS + con.col, code = con.ch[k];
    const f = pal32[con.bg[k]], b = pal32[con.fg[k]];
    for (let y = 0; y < 10; y++) {
      const bits = m.police[code * 10 + y];
      const o = (con.row * 10 + y) * L + con.col * 8;
      for (let x = 0; x < 8; x++) dest[o + x] = (bits & (0x80 >> x)) ? f : b;
    }
  }
}
function dessiner() {
  rendre(vue.img, vue.pal, pixels, true);
  ctxT.putImageData(image, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(tampon, 0, 0, ecran.width, ecran.height);
}
// vidéo : une image de la vidéo par image de la machine, à intervalles réguliers
// de 20 ms (et non au rythme de l'écran de l'ordinateur, souvent 60 Hz)
const tamponV = document.createElement('canvas'); tamponV.width = L; tamponV.height = H;
const ctxTV = tamponV.getContext('2d'), imageV = ctxTV.createImageData(L, H), pixelsV = new Uint32Array(imageV.data.buffer);
let derniereV = null;
function imageVideo() {
  const f = fileVideo.shift() || derniereV;   // rien de neuf : on répète la précédente
  if (!f) return;
  derniereV = f;
  rendre(f.img, f.pal, pixelsV, true);
  ctxTV.putImageData(imageV, 0, 0);
  const cv = toileVideo.getContext('2d');
  cv.imageSmoothingEnabled = false;
  cv.drawImage(tamponV, 0, 0, toileVideo.width, toileVideo.height);
}

let avant = performance.now();
function boucle(t) {
  let dt = t - avant; avant = t;
  if (dt > 100) dt = 100;
  if (dt > 0) m.executer(Math.round(8000 * dt));
  dessiner();
  requestAnimationFrame(boucle);
}
// ---- page d'œuvre publiée : démarrage au premier clic
const OE = window.REBOOT65_OEUVRE;
function injecterOeuvre() {
  if (!m.con.edition) { setTimeout(injecterOeuvre, 50); return; }
  const prog = base64EnOctets(OE.programme), deb = m.ram[0x28] | m.ram[0x29] << 8;
  m.ram.set(prog, deb);
  const fin = deb + prog.length;
  m.ram[0x2A] = fin & 255; m.ram[0x2B] = fin >> 8;
  if (OE.etendue) m.xram.set(base64EnOctets(OE.etendue.donnees), OE.etendue.adresse);
  if (OE.lancer) coller('RUN\n');
}
if (OE) {
  document.title = OE.titre;
  if (OE.seul) document.body.classList.add('oeuvre');
  const voile = document.getElementById('voile');
  voile.hidden = false;
  voile.addEventListener('click', () => {
    voile.hidden = true; demarrerSon(); m.reset(); injecterOeuvre(); saisie.focus();
  });
}
listerFichiers();
m.reset();
saisie.focus();
requestAnimationFrame(boucle);
})();
