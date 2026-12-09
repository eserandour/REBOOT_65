// ui/fichiers.js — REBOOT 65 (studio) : panneau Fichiers, mémoire étendue (images,
// sons, fichiers), import par glisser-déposer, conversion des images.
// © 2026 ENTROPIE, licence MIT.
(function () {
'use strict';
const U = window.R65UI, m = U.m, saisie = U.saisie;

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
        if (k.startsWith(U.PREFIXE_ET)) { try { const e = JSON.parse(localStorage.getItem(k)); e.garde = true; l.set(e.nom, e); } catch (x) {} }
      }
    } catch (x) {}
    return [...l.values()].sort((a, b) => a.adresse - b.adresse || a.nom.localeCompare(b.nom));
  },
  ajouter(e, octets) {
    const v = Object.assign({}, e, {donnees: U.octetsEnBase64(octets)});
    // un nouveau chargement remplace ce qui occupait la même zone
    for (const x of this.liste()) if (x.nom !== e.nom && x.adresse < e.adresse + octets.length && e.adresse < x.adresse + x.taille) this.supprimer(x.nom);
    let garde = false;
    try { localStorage.setItem(U.PREFIXE_ET + e.nom, JSON.stringify(v)); garde = true; etendueSeance.delete(e.nom); } catch (x) {}
    if (!garde) etendueSeance.set(e.nom, Object.assign(v, {garde: false}));
    listerFichiers();
    return garde;
  },
  supprimer(nom) {
    etendueSeance.delete(nom);
    try { localStorage.removeItem(U.PREFIXE_ET + nom); } catch (x) {}
  },
  remettre(e) { const o = U.base64EnOctets(e.donnees); m.xram.set(o.subarray(0, Math.max(0, 0x200000 - e.adresse)), e.adresse); return o; }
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
  const o = U.base64EnOctets(e.donnees), c = document.createElement('canvas'); c.width = 320; c.height = 200;
  const g = c.getContext('2d'), id = g.createImageData(320, 200);
  for (let i = 0; i < 64000; i++) { const p = o[768 + i] * 3;
    id.data[i*4] = o[p]; id.data[i*4+1] = o[p+1]; id.data[i*4+2] = o[p+2]; id.data[i*4+3] = 255; }
  g.putImageData(id, 0, 0);
  c.toBlob(b => U.telecharger(U.nomPropre(e.nom) + '.png', b, 'image/png'), 'image/png');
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
    const commande = c => { etendue.remettre(e); if (!U.taperSiPret(c + '\n')) alert('Remis en mémoire étendue. Le BASIC n\'attend pas de commande : tapez ' + c + '.'); saisie.focus(); };
    const boutons = [];
    let desc;
    if (e.genre === 'image') {
      desc = 'image 320 × 200, emplacement ' + e.n;
      boutons.push(bouton('SHOW ' + e.n, () => commande('SHOW ' + e.n)), ' ', bouton('Télécharger .png', () => telechargerImage(e)));
    } else if (e.genre === 'son') {
      const c = 'SAMPLE ' + e.adresse + ',' + e.taille + ',' + e.freq;
      desc = 'son, ' + (e.taille / e.freq).toFixed(2) + ' s à ' + e.freq + ' Hz, adresse ' + e.adresse;
      boutons.push(bouton('Écouter', () => commande(c)), ' ', bouton('Télécharger .wav', () => U.telecharger(U.nomPropre(e.nom) + '.wav', wav8(U.base64EnOctets(e.donnees), e.freq), 'audio/wav')));
    } else {
      desc = e.taille + ' octets, adresse ' + e.adresse + ' (banque ' + (e.adresse >> 13) + ')';
      boutons.push(bouton('Remettre en mémoire', () => { etendue.remettre(e); saisie.focus(); }), ' ',
        bouton('Télécharger', () => U.telecharger(e.fichier || U.nomPropre(e.nom), U.base64EnOctets(e.donnees))));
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
  const noms = U.nomsFichiers();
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
      bLoad.onclick = () => { if (!U.taperSiPret('LOAD "' + n + '"\n')) alert('Le BASIC n\'attend pas de commande.'); saisie.focus(); };
      boutons.push(bLoad, ' ');
    }
    const ext = type === 'prg' ? '.prg' : '.seq';
    const bDl = document.createElement('button'); bDl.textContent = 'Télécharger ' + ext;
    bDl.onclick = () => U.telecharger(n + ext, m.stockage.lire(n, type));
    const bSup = document.createElement('button'); bSup.textContent = 'Supprimer';
    bSup.onclick = () => { if (confirm('Supprimer « ' + n + ' » ?')) { try { localStorage.removeItem(U.cle(n, type)); } catch (e) {} listerFichiers(); } };
    boutons.push(bDl, ' ');
    if (type === 'prg') {
      const d = m.stockage.lire(n, type);
      if (d && d.length > 2 && [0x0401, 0x0801].includes(d[0] | d[1] << 8)) {   // programme BASIC (REBOOT 65 ou C64)
        const bBas = document.createElement('button'); bBas.textContent = 'Télécharger .bas';
        bBas.onclick = () => U.telechargerBas(m.listerBASIC(m.stockage.lire(n, type).subarray(2)), U.nomPropre(n) || 'programme');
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

function recevoirFichier(f) {
  const ext = (f.name.match(/\.([^.]+)$/) || ['', ''])[1].toLowerCase();
  const base = f.name.replace(/\.[^.]+$/, '');
  if (ext === 'r65') { U.reprendreEtat(f); return; }
  if (ext === 'prg') {
    const r = new FileReader();
    r.onload = () => {
      const d = new Uint8Array(r.result);
      m.stockage.ecrire(base, d);
      listerFichiers();
      if (!U.taperSiPret('LOAD "' + base + '"\n')) alert('« ' + base + ' » est rangé dans les fichiers : tapez LOAD "' + base + '".');
      saisie.focus();
    };
    r.readAsArrayBuffer(f);
  } else if (ext === 'seq') {
    const r = new FileReader();
    r.onload = () => { m.stockage.ecrire(base, new Uint8Array(r.result), 'seq'); listerFichiers();
      alert('Fichier de données « ' + base + ' » rangé : OPEN 1,8,2,"' + base + '" pour le lire.'); };
    r.readAsArrayBuffer(f);
  } else if (ext === 'bas' || ext === 'txt') {
    U.lireTexte(f, t => U.ouvrirCollage(t));
  } else if (ext === 's' || ext === 'asm') {
    U.lireTexte(f, U.ouvrirSource);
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
        const ac = U.sortieSon().audio || new AC();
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

U.bus.on('fichiers:change', listerFichiers);
U.bus.on('panneau:ouvert', id => { if (id === 'pFichiers') listerFichiers(); });
listerFichiers();
Object.assign(U, {listerFichiers, recevoirFichier, etendue});
})();
