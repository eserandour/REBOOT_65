// ui/video.js — REBOOT 65 (lecteur) : enregistrer une vidéo de l'écran et du son
// (1280 × 800, 16/10, 50 images par seconde). © 2026 ENTROPIE, licence MIT.
(function () {
'use strict';
const U = window.R65UI, saisie = U.saisie;
const {L, H} = window.Reboot65;

const boutonVideo = document.getElementById('video');
let video = null, toileVideo = null;
const fileVideo = [];                         // images en attente pour la vidéo
U.bus.on('machine:image', vue => {
  if (!toileVideo) return;
  if (fileVideo.length > 5) fileVideo.shift();   // retard trop grand : on rattrape
  fileVideo.push({img: vue.img.slice(), pal: vue.pal.slice()});
});
function formatVideo() {
  // MP4 (H.264 + AAC) si le navigateur sait le faire : il se lit partout ; sinon WebM
  const essais = ['video/mp4;codecs=avc1.640033,mp4a.40.2', 'video/mp4;codecs=avc1.640033,opus', 'video/mp4;codecs=avc1',
    'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];
  return essais.find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';
}
function arreterVideo() { if (video && video.rec.state !== 'inactive') video.rec.stop(); }
boutonVideo.addEventListener('click', () => {
  if (video) { arreterVideo(); saisie.focus(); return; }
  if (!window.MediaRecorder || !U.ecran.captureStream) { alert('Ce navigateur ne sait pas enregistrer de vidéo.'); return; }
  U.demarrerSon();
  // la vidéo est filmée sur une toile à part de 1280 × 800, où chaque image
  // est recopiée agrandie exactement 4 fois (voir imageVideo)
  const toile = document.createElement('canvas'); toile.width = L * 4; toile.height = H * 4;
  toileVideo = toile;
  // la toile reçoit une image de la machine toutes les 20 ms (voir imageVideo) ;
  // le navigateur la filme à chaque changement, jusqu'à 50 fois par seconde.
  // (captureStream(0) avec requestFrame ne marche pas partout : Firefox ne
  // filme pas une toile qui n'est pas dans la page.)
  const flux = toile.captureStream(50);
  fileVideo.length = 0; derniereV = null;
  let sortieSon = null;
  const {audio, proc: procSon} = U.sortieSon();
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
    U.telecharger('reboot65-video-' + U.horodatage() + '.' + ext, blob, t);
    U.informer('Vidéo enregistrée (' + ext.toUpperCase() + ', ' + Math.round(blob.size / 1048576 * 10) / 10 + ' Mo).');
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

// vidéo : une image de la vidéo par image de la machine, à intervalles réguliers
// de 20 ms (et non au rythme de l'écran de l'ordinateur, souvent 60 Hz)
const tamponV = document.createElement('canvas'); tamponV.width = L; tamponV.height = H;
const ctxTV = tamponV.getContext('2d'), imageV = ctxTV.createImageData(L, H), pixelsV = new Uint32Array(imageV.data.buffer);
let derniereV = null;
function imageVideo() {
  const f = fileVideo.shift() || derniereV;   // rien de neuf : on répète la précédente
  if (!f) return;
  derniereV = f;
  U.rendre(f.img, f.pal, pixelsV, true);
  ctxTV.putImageData(imageV, 0, 0);
  const cv = toileVideo.getContext('2d');
  cv.imageSmoothingEnabled = false;
  cv.drawImage(tamponV, 0, 0, toileVideo.width, toileVideo.height);
}
})();
