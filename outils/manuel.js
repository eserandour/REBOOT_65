// manuel.js — REBOOT 65 : convertit doc/manuel.md en manuel.html.
// Petit convertisseur Markdown (titres, paragraphes, listes, tableaux,
// code, images, gras, liens). © 2026 ENTROPIE, licence MIT.
const fs = require('fs'), path = require('path');
const ici = path.join(__dirname, '..');
const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function enLigne(t) {
  const morceaux = t.split(/(`[^`]*`)/);
  return morceaux.map(m => {
    if (m.startsWith('`') && m.endsWith('`') && m.length > 1) return '<code>' + esc(m.slice(1, -1)) + '</code>';
    let h = esc(m);
    h = h.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1">');
    h = h.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
    h = h.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    return h;
  }).join('');
}
function convertir(md) {
  const l = md.replace(/\r/g, '').split('\n'), out = [];
  let i = 0;
  // ancre d'un titre, rendue unique (« son », puis « son-2 »…)
  const dejaVues = {};
  const ancre = t => {
    const a = t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    dejaVues[a] = (dejaVues[a] || 0) + 1;
    return dejaVues[a] > 1 ? a + '-' + dejaVues[a] : a;
  };
  const sommaire = [];
  while (i < l.length) {
    const s = l[i];
    if (!s.trim()) { i++; continue; }
    if (s.startsWith('```')) {
      const c = []; i++;
      while (i < l.length && !l[i].startsWith('```')) c.push(l[i++]);
      i++; out.push('<pre><code>' + esc(c.join('\n')) + '</code></pre>'); continue;
    }
    const t = /^(#{1,3}) (.*)$/.exec(s);
    if (t) {
      const n = t[1].length, a = ancre(t[2]);
      if (n === 2) sommaire.push('<a href="#' + a + '">' + esc(t[2]) + '</a>');
      out.push('<h' + n + ' id="' + a + '">' + enLigne(t[2]) + '</h' + n + '>'); i++; continue;
    }
    if (s.startsWith('|')) {
      const rangs = [];
      while (i < l.length && l[i].startsWith('|')) rangs.push(l[i++]);
      const cell = r => r.trim().replace(/^\||\|$/g, '').split('|').map(x => x.trim());
      const tete = cell(rangs[0]), corps = rangs.slice(2).map(cell);
      const vide = tete.every(x => !x);
      out.push('<table>' + (vide ? '' : '<thead><tr>' + tete.map(x => '<th>' + enLigne(x) + '</th>').join('') + '</tr></thead>') +
        '<tbody>' + corps.map(r => '<tr>' + r.map(x => '<td>' + enLigne(x) + '</td>').join('') + '</tr>').join('') + '</tbody></table>');
      continue;
    }
    if (/^- /.test(s)) {
      const it = [];
      while (i < l.length && /^- /.test(l[i])) it.push(l[i++].slice(2));
      out.push('<ul>' + it.map(x => '<li>' + enLigne(x) + '</li>').join('') + '</ul>'); continue;
    }
    const p = [];
    while (i < l.length && l[i].trim() && !/^(#|```|\||- )/.test(l[i])) p.push(l[i++]);
    const h = enLigne(p.join(' '));
    out.push(/^<img [^>]*>$/.test(h) ? '<figure>' + h + '</figure>' : '<p>' + h + '</p>');
  }
  return {corps: out.join('\n'), sommaire};
}
const version = fs.readFileSync(path.join(ici, 'VERSION'), 'utf8').trim();
const {corps, sommaire} = convertir(fs.readFileSync(path.join(ici, 'doc/manuel.md'), 'utf8'));
const page = `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>REBOOT 65 — manuel</title>
<style>
  html, body { margin: 0; background: #101018; color: #d0d0e0; font: 16px/1.55 system-ui, sans-serif; }
  main { max-width: 960px; margin: 0 auto; padding: 16px 16px 60px; }   /* comme la page de la machine */
  /* en-tête : même police et mêmes tailles que la page de la machine (src/index.html) */
  .entete h1 { font: 700 20px/1.4 system-ui, sans-serif; letter-spacing: .15em; margin: 0 0 4px; color: #e8e8ff; }
  .entete .sous-titre { font: 15px/1.4 system-ui, sans-serif; margin: 0 0 12px; color: #a8a8c0; }
  .entete .sous-titre a { color: #a8a8c0; }
  .entete .ici { color: #e8e8ff; }
  .entete h1 a { color: inherit; text-decoration: none; }
  /* bouton bien visible pour aller à la machine (couleurs de l'écran bleu) */
  .lancer { margin: 4px 0 18px; }
  .lancer a { display: inline-block; background: #0000aa; color: #ffffff; border: 2px solid #88aaff; border-radius: 6px;
              padding: 10px 22px; font: 600 17px/1.2 system-ui, sans-serif; text-decoration: none; letter-spacing: .03em; }
  .lancer a:hover, .lancer a:focus { background: #2a2ad0; border-color: #c8d4ff; }
  h2 { font-size: 20px; color: #e8e8ff; margin: 36px 0 10px; padding-top: 8px; border-top: 1px solid #2a2a44; }
  h3 { font-size: 17px; color: #e0e0f8; margin: 24px 0 8px; }
  a { color: #9db0ff; }
  code { font: 14px ui-monospace, Consolas, monospace; background: #1c1c30; padding: 1px 4px; border-radius: 3px; color: #f0f0ff; }
  pre { background: #0000aa; color: #88aaff; padding: 12px 14px; border-radius: 4px; overflow: auto; }
  pre code { background: none; padding: 0; color: inherit; font-size: 15px; }
  table { border-collapse: collapse; margin: 10px 0; }
  td, th { border-bottom: 1px solid #2a2a44; padding: 5px 12px 5px 0; vertical-align: top; text-align: left; }
  th { color: #e8e8ff; }
  figure { margin: 14px 0; }
  img { display: block; width: 640px; max-width: 100%; image-rendering: pixelated; }
  .sommaire { font-size: 14px; color: #9090a8; }
  .sommaire a { margin-right: 12px; white-space: nowrap; }
</style>
</head>
<body>
<main>
<header class="entete">
  <h1><a href="index.html" title="Lancer la machine">REBOOT 65</a></h1>
  <p class="sous-titre">Ordinateur virtuel 8 bits entièrement libre, dans le navigateur. Version ${version} · <span class="ici" aria-current="page">Manuel</span> · <a href="doc/assembleur/programmer-en-assembleur.pdf" target="_blank" rel="noopener">Programmer en assembleur</a> (PDF)</p>
</header>
${corps.replace(/<h1[^>]*>.*?<\/h1>\n?/, '<p class="lancer"><a href="index.html">▶ Lancer la machine</a></p>\n<p class="sommaire">' + sommaire.join(' ') + '</p>\n')}
</main>
</body>
</html>
`;
fs.writeFileSync(path.join(ici, 'manuel.html'), page);
console.log('manuel.html écrit');
