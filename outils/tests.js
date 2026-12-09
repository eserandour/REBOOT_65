// tests.js — REBOOT 65 : vérifications automatiques, sans navigateur.
// Usage : node outils/construire.js && node outils/tests.js
const {demarrer} = require('./tester.js');
const K = (...c) => String.fromCharCode(...c);
let ok = 0, ko = 0;

function essai(nom, saisie, attendu, secondes, prep) {
  const m = demarrer();
  if (prep) prep(m);
  m.taper(K(147) + saisie, secondes || 0.4);
  const e = m.ecran();
  const bon = attendu instanceof RegExp ? attendu.test(e) : e.includes(attendu);
  if (bon) ok++; else { ko++; console.log('ÉCHEC : ' + nom + '\n' + e + '\n'); }
  return m;
}

const m0 = demarrer();
if (/REBOOT 65 BASIC/.test(m0.ecran()) && /31743 BYTES FREE/.test(m0.ecran()) && /READY\./.test(m0.ecran())) ok++;
else { ko++; console.log('ÉCHEC : démarrage\n' + m0.ecran()); }

essai('calcul', '?2+2*3;2^10;-7/2;int(-3.5);abs(-4)\n', ' 8  1024 -3.5 -4  4');
essai('précision', '?1/3;sqr(2);exp(1)\n', ' .333333333  1.41421356  2.71828183');
essai('trigonométrie', '?sin(1);cos(1);atn(1)*4\n', ' .841470985  .540302306  3.14159266');
essai('chaînes', 'a$="bonjour":?mid$(a$,2,3);left$(a$,2);right$(a$,3);len(a$)\n', 'onjboour 7');
essai('accents dans les chaînes', '?"Élève à l\'école : ÇA, Œ, €"\n', "Élève à l'école : ÇA, Œ, €");
essai('mots-clés en minuscules', '10 for i=1 to 3:print i;:next\nlist\nrun\n', /10 FOR I=1 TO 3:PRINT I;:NEXT[\s\S]* 1  2  3/, 0.8);
essai('erreur longue', 'prnt 1\n', '?SYNTAX ERROR');
essai('division par zéro', '?1/0\n', '?DIVISION BY ZERO ERROR');
essai('entiers et tableaux', 'dim a%(5):a%(2)=-3:?a%(2)*2\n', '-6');
essai('GOSUB', '10 gosub 30:?"b":end\n30 ?"a":return\nrun\n', /a\nb/, 0.8);
essai('INPUT', '10 input "nom";n$:?"salut ";n$\nrun\nGérard\n', 'salut Gérard', 1);
essai('GET', '10 get k$:if k$="" then 10\n20 ?asc(k$)\nrun\nz', ' 122', 1);
essai('TI$', '?len(ti$);ti>0\n', ' 6 -1');
essai('PEEK de la ROM et vecteurs', '?peek(65532);peek(65533)\n', ' 0  227');
essai('SYS', 'poke 30000,169:poke 30001,42:poke 30002,133:poke 30003,251:poke 30004,96\nsys 30000:?peek(251)\n', ' 42');
essai('BRK', 'poke 30000,0:sys 30000\n', 'BRK $7530');
essai('OPEN fichier absent', 'open 1,8,2,"absent"\n', '?FILE NOT FOUND ERROR');
essai('défilement', 'for i=1 to 40:?i:next\n', /39\n 40\n\nREADY\./, 1);
essai('TAB et SPC', '?"a";tab(10);"b";spc(3);"c"\n', 'a         b   c');
essai('lignes de 80 caractères', '?"' + '1234567890'.repeat(7) + '"\n', '1234567890'.repeat(4));
{
  const m = essai('SAVE', '10 ?"sauvé"\nsave "essai"\n', 'READY.', 0.6);
  m.taper('new\nload "essai"\nlist\n', 0.6);
  if (/10 PRINT"sauvé"/.test(m.ecran())) ok++; else { ko++; console.log('ÉCHEC : LOAD\n' + m.ecran()); }
  m.taper('verify "essai"\n', 0.4);
  if (/OK/.test(m.ecran())) ok++; else { ko++; console.log('ÉCHEC : VERIFY\n' + m.ecran()); }
  m.taper('load "absent"\n', 0.4);
  if (/FILE NOT FOUND ERROR/.test(m.ecran())) ok++; else { ko++; console.log('ÉCHEC : fichier absent\n' + m.ecran()); }
}
{
  const m = essai('STOP', '10 goto 10\nrun\n', 'run', 0.4);
  m.appuyerStop(); m.attendre(0.2);
  if (/BREAK IN  10/.test(m.ecran())) ok++; else { ko++; console.log('ÉCHEC : STOP\n' + m.ecran()); }
}
{ // éditeur plein écran : corriger une ligne listée
  const m = essai('éditeur', '10 print "a"\nlist\n', 'READY.', 0.5);
  m.taper(K(145, 145) + K(29).repeat(10) + 'X"\nlist\n', 0.5);
  if (/10 PRINT X""/.test(m.ecran())) ok++; else { ko++; console.log('ÉCHEC : éditeur\n' + m.ecran()); }
}

// ---- graphisme (étape 2)
essai('PSET et POINT', 'pset 10,20,77:?point(10,20);point(-1,0);point(320,0)\n', ' 77 -1 -1');
essai('LINE', 'cls 0:line 0,0,99,99,5:?point(50,50);point(99,99);point(50,51)\n', ' 5  5  0');
essai('LINE horizontale', 'cls 0:line 300,5,-10,5,9:?point(0,5);point(300,5);point(301,5)\n', ' 9  9  0');
essai('BOX plein et découpage', 'cls 0:box -5,-5,10,10,3,1:?point(0,0);point(10,10);point(11,10)\n', ' 3  3  0');
essai('BOX contour', 'cls 0:box 10,10,20,20,4:?point(10,15);point(15,15);point(20,20)\n', ' 4  0  4');
essai('CIRCLE', 'cls 0:circle 100,100,10,6:?point(110,100);point(100,90);point(100,100)\n', ' 6  6  0');
essai('CIRCLE rond (pixels carrés)', 'cls 0:circle 100,100,60,6:?point(100,40);point(100,39);point(40,100)\n', ' 6  0  6');
essai('CIRCLE plein', 'cls 0:circle 100,100,60,5,1:?point(41,100);point(39,100);point(100,41)\n', ' 5  0  5');
essai('CIRCLE plein : bord haut', 'cls 0:circle 100,100,60,5,1:?point(100,100);point(100,39)\n', ' 5  0');
essai('CIRCLE de rayon 0 : un point', 'cls 0:circle 1,79,0,4:?point(1,79);point(2,79)\n', ' 4  0');
essai('bas de l\'écran : ligne 199', 'cls 0:pset 319,199,5:?point(319,199);point(319,200)\n', ' 5 -1');
essai('CLS couleur', 'cls 2:?point(319,199)\n', ' 2');
essai('PAGE et COPY', 'page 0,1:pset 5,5,77:page 0,0:?point(5,5);\ncopy 1,2:page 0,2:?point(5,5):page 0,0\n', /0\n[\s\S]* 77/, 0.6);
essai('PALETTE', 'palette 200,10,20,30\n', 'READY.', 0.3, null);
essai('BANK', 'bank 3:poke 32768,42:bank 4:?peek(32768);:bank 3:?peek(32768)\n', ' 0  42');
essai('WAIT VBL', 't=ti:for i=1 to 50:wait vbl:next:?ti-t\n', / 6[01]\n/, 1.5);
essai('LOCATE et COLOR', 'color 1,0:locate 5,3:?"ici"\n', /\n\n\n     ici/);
essai('LIST des nouveaux mots', '10 cls:pset 1,1,1:line 1,1,2,2,3:box 1,1,2,2,3,1:circle 1,1,1,1\n20 palette 1,1,1,1:page 0:copy 0,1:bank 0\n30 color 1:locate 0,0:wait vbl:?point(1,1)\nlist\n',
  /10 CLS:PSET 1,1,1:LINE 1,1,2,2,3:BOX 1,\n1,2,2,3,1:CIRCLE 1,1,1,1\n 20 PALETTE 1,1,1,1:PAGE 0:COPY 0,1:BANK\n 0\n 30 COLOR 1:LOCATE 0,0:WAIT VBL:PRINTPOI\nNT\(1,1\)/, 0.8);
essai('coordonnées trop grandes', 'line 0,0,9000,0,1\n', '?ILLEGAL QUANTITY ERROR');
essai('page 3 (quatre pages)', 'page 0,3:pset 2,2,9:page 0,0:?point(2,2);:page 0,3:?point(2,2):page 0,0\n', /0\n[\s\S]* 9/, 0.6);
essai('page inexistante', 'page 4\n', '?ILLEGAL QUANTITY ERROR');
essai('LOCATE dernière rangée', 'locate 0,20\n', '?ILLEGAL QUANTITY ERROR');
{
  const m = demarrer();
  m.taper('palette 200,10,20,30\n', 0.3);
  const p = m.palette.slice(600, 603).join(',');
  if (p === '10,20,30') ok++; else { ko++; console.log('ÉCHEC : PALETTE ' + p); }
}

// ---- son (étape 3)
function energie(m) {
  const L = new Float32Array(4410), R = new Float32Array(4410);
  m.son.generer(L, R, 4410, 44100);
  let e = 0; for (let i = 0; i < 4410; i++) e += L[i] * L[i] + R[i] * R[i];
  return e;
}
function verif(nom, cond, m) { if (cond) ok++; else { ko++; console.log('ÉCHEC : ' + nom + (m ? '\n' + m.ecran() : '')); } }
{
  const m = demarrer();
  verif('silence au démarrage', energie(m) === 0);
  m.taper('sound 0,440\n', 0.3);
  verif('SOUND règle la fréquence', m.son.r[0] === 0xE0 && m.son.r[1] === 6 && (m.son.r[2] & 0x80), m);
  verif('SOUND produit un son', energie(m) > 1, m);
  m.taper('sound 0,0\n', 0.3);
  verif('SOUND v,0 relâche la note', !(m.son.r[2] & 0x80), m);
  m.taper('sound 1,262,25\n', 0.1);
  verif('note tenue', m.son.r[10] & 0x80, m);
  m.attendre(0.6);
  verif('durée en images', !(m.son.r[10] & 0x80), m);
  m.taper('envelope 2,1,2,3,4:wave 2,3,99:volume 2,77,11\n', 0.3);
  verif('ENVELOPE WAVE VOLUME', m.son.r[20] === 0x12 && m.son.r[21] === 0x34 && (m.son.r[18] & 3) === 3 && m.son.r[19] === 99 && m.son.r[22] === 77 && m.son.r[23] === 11, m);
  m.taper('10 bank 0:for i=0 to 63:poke 32768+i,128+100*sin(i/32*3.14159):next\n20 sample 0,64,28160,1\nrun\n', 2);
  verif('SAMPLE en boucle', m.son.ech.actif, m);
  const L = new Float32Array(4410), R = new Float32Array(4410); m.son.generer(L, R, 4410, 44100);
  let z = 0; for (let i = 1; i < 4410; i++) if (L[i - 1] < 0 && L[i] >= 0) z++;
  verif('échantillon à 440 Hz (' + z + ' périodes en 0,1 s)', z >= 43 && z <= 45);
  m.taper('sample 0,0,0\n', 0.3);
  verif('SAMPLE 0,0,0 arrête', !m.son.ech.actif, m);
}
essai('voix inexistante', 'sound 8,100\n', '?ILLEGAL QUANTITY ERROR');
essai('enveloppe hors limites', 'envelope 0,16,0,0,0\n', '?ILLEGAL QUANTITY ERROR');
essai('fréquence trop haute', 'sound 0,20000\n', '?ILLEGAL QUANTITY ERROR');
essai('LIST des mots du son', '10 sound 0,440,5:envelope 0,1,2,3,4\n20 wave 0,2,64:volume 0,9:sample 0,1,2\nlist\n',
  / 10 SOUND 0,440,5:ENVELOPE 0,1,2,3,4\n 20 WAVE 0,2,64:VOLUME 0,9:SAMPLE 0,1,2/, 0.6);

// ---- moniteur et assembleur (étape 4)
{
  const {Moniteur} = require('../src/moniteur.js');
  const m = demarrer(), mo = new Moniteur(m);
  verif('désassembleur', /\$E300  78         SEI\n\$E301  D8         CLD\n\$E302  A2 FF      LDX #\$FF/.test(mo.commande('d e300 e302')));
  verif('mémoire', mo.commande('m fffc fffc').startsWith('$FFFC  00 E3'));
  verif('registres non lus', mo.commande('m fe00 fe07').includes('-- -- -- -- -- -- -- --'));
  mo.commande('a 0380 LDA #$41'); mo.commande('a 0382 JSR $FFD2'); mo.commande(': 0385 60');
  verif('assembleur ligne à ligne', /LDA #\$41[\s\S]*JSR \$FFD2[\s\S]*RTS/.test(mo.commande('d 0380 0385')));
  m.taper('sys 896\n', 0.3);
  verif('SYS du code assemblé', /sys 896\nA\n/.test(m.ecran()), m);
  verif('pas d\'écriture en ROM', mo.commande('a c000 NOP').startsWith('?'));
  const r = mo.charger('* = $8000\n LDX #0\nB: LDA M,X\n BEQ F\n JSR $FFD2\n INX\n BNE B\nF: RTS\nM: .text "ÇA MARCHE"\n .byte 13,0', 255);
  verif('assembleur complet', r.n === 25 && r.min === 0x8000, null);
  m.taper('bank 255:sys 32768\n', 0.3);
  verif('code en banque 255', /ÇA MARCHE/.test(m.ecran()), m);
  verif('erreur d\'assemblage', mo.charger(' LDA #300', 0).erreurs[0].includes('ligne 1'));
}

// ---- fichiers de données, images, texte sans fond
{
  const m = demarrer();
  m.taper('10 open 2,8,2,"notes,w"\n20 for i=1 to 3:print#2,"ligne";i:next\n30 print#2,"élève"\n40 close 2\nrun\n', 1);
  verif('PRINT# écrit un fichier de données', m.fichiers['seq:notes'] && m.fichiers['seq:notes'].length > 20, m);
  m.taper('new\n10 open 1,8,2,"notes"\n20 input#1,a$:print a$;st\n30 if st=0 then 20\n40 close 1\nrun\n', 1);
  verif('INPUT# relit le fichier et ST signale la fin', /ligne 1  0\nligne 2  0\nligne 3  0\nélève 64/.test(m.ecran()), m);
  m.taper('new\n10 open 3,8,2,"notes,a":print#3,"suite":close 3\n20 open 3,8,2,"notes"\n30 get#3,a$:n=n+1:if st=0 then 30\n40 close 3:print n\nrun\n', 1);
  verif('ajout (,A) et GET#', / 39\n/.test(m.ecran()), m);
  m.taper('open 4,3:print#4,"vers l\'écran":close 4\n', 0.4);
  verif('OPEN sur l\'écran (périphérique 3)', /vers l'écran\n/.test(m.ecran()), m);
  m.taper('open 1,8,2,"x,w":open 1\n', 0.4);
  verif('?FILE OPEN ERROR', m.ecran().includes('?FILE OPEN ERROR'), m);
  m.taper('close 1:open 1,9\n', 0.4);
  verif('?DEVICE NOT PRESENT ERROR', m.ecran().includes('?DEVICE NOT PRESENT ERROR'), m);
  m.taper('input#9,a\n', 0.4);
  verif('?FILE NOT OPEN ERROR', m.ecran().includes('?FILE NOT OPEN ERROR'), m);
  m.taper('print "encore"\n', 0.4);
  verif('retour à l\'écran après une erreur', /encore\n/.test(m.ecran()), m);
}
{
  const m = demarrer();
  const a = 3 * 65536;
  for (let i = 0; i < 768; i++) m.xram[a + i] = i & 255;
  for (let i = 0; i < 64000; i++) m.xram[a + 768 + i] = (i * 7) & 255;
  m.taper('show 3:?point(0,1)\n', 0.4);
  verif('SHOW copie les pixels', m.ecran().includes(' ' + ((320 * 7) & 255)), m);
  verif('SHOW charge la palette', m.palette[5] === 5 && m.palette[600] === (600 & 255));
  m.taper('show 3,2,0:page 0,2:?point(1,0):page 0,0\n', 0.4);
  verif('SHOW vers une autre page', m.ecran().includes(' 7\n'), m);
  m.taper('show 32\n', 0.3);
  verif('SHOW 32 refusé', m.ecran().includes('?ILLEGAL QUANTITY ERROR'), m);
}
{
  const m = demarrer();
  m.taper('cls 9:color 1,0,1:locate 0,5:print "M";:?:?point(0,50);point(2,52);point(1,52)\n', 0.4);
  verif('texte sans fond', / 9  9  1\n/.test(m.ecran()), m);
  m.taper('cls 9:color 1,0,0:locate 0,5:print "M";:?:?point(0,50);point(1,52)\n', 0.4);
  verif('texte avec fond', / 0  1\n/.test(m.ecran()), m);
}

{
  const m = demarrer();
  m.taper('show 31:box 8,3,100,8,1:box 3,8,8,100,2\n', 0.4);
  verif('SHOW 31 accepté', !m.ecran().includes('ERROR'), m);
  verif('BOX ne touche pas aux variables des fichiers', m.ram[0x354] === 0 && m.ram[0x355] === 3, m);
  m.taper('?"suite"\n', 0.3);
  verif('affichage normal après BOX', /suite\n/.test(m.ecran()), m);
}

{
  // sauver l'état en plein programme, le reprendre dans une autre machine :
  // les deux doivent continuer exactement de la même façon
  const {Machine} = require('../src/machine.js');
  const m = demarrer();
  m.taper('10 open 2,8,2,"journal,w":print#2,"debut"\n20 cls 0:for i=0 to 400\n30 circle rnd(1)*320,rnd(1)*200,rnd(1)*40,i and 255\n40 palette 200,i and 255,0,0:next\n50 print#2,"fin":close 2:print "termine"\nrun\n', 0.05);
  m.executer(1000000);
  const etat = m.sauverEtat({titre: 'essai'});
  const m2 = demarrer();
  const e = m2.chargerEtat(etat);
  verif('état : en-tête relu', e.info.titre === 'essai' && Machine.enteteEtat(etat).format === 'REBOOT 65 état' && m2.memeROM(e), m2);
  verif('état : mémoires identiques', m2.ram.every((v, i) => v === m.ram[i]) && m2.vram.every((v, i) => v === m.vram[i]) && m2.cpu.pc === m.cpu.pc, m2);
  m.executer(8000000 * 7); m2.executer(8000000 * 7);
  verif('état : la suite est identique', m2.vram.every((v, i) => v === m.vram[i]) && m2.ecran() === m.ecran() && m2.palette[600] === m.palette[600], m2);
  verif('état : programme terminé', /termine/.test(m2.ecran()), m2);
  const j = m2.fichiers['seq:journal'];
  verif('état : fichier ouvert repris', j && new TextDecoder().decode(j).replace(/\r\n?/g, '|') === 'debut|fin|', m2);
  m2.taper('?"apres"\n', 0.3);
  verif('état : saisie possible ensuite', /apres\n/.test(m2.ecran()), m2);
  let refus = false;
  try { m2.chargerEtat(new Uint8Array(100)); } catch (x) { refus = true; }
  verif('état : fichier étranger refusé', refus);
}

{
  // programme en texte (.bas) : relu et retapé, il redonne exactement les mêmes octets
  const m = demarrer();
  m.taper('10 rem À éTÉ : print "x"\n20 print "Hé, ÉCOLE €":for i=1 to 3:next i\n30 data un,"de:ux":print π\n40 cls 0:circle 1,2,3,4:sound 0,440,10:show 0:wait vbl:?point(1,2)\n50 if a>=1 and b<>2 then goto 10\n', 0.8);
  const t = m.programmeEnTexte();
  verif('.bas : mots-clés et accents', t.startsWith('10 REM À éTÉ : print "x"\n20 PRINT "Hé, ÉCOLE €":FOR I=1 TO 3:NEXT I\n30 DATA un,"de:ux":PRINT π\n40 CLS 0:CIRCLE 1,2,3,4:SOUND 0,440,10:SHOW 0:WAIT VBL:PRINTPOINT(1,2)\n50 IF A>=1 AND B<>2 THEN GOTO 10\n'), m);
  const prog = m.ram.slice(0x401, m.ram[0x2A] | m.ram[0x2B] << 8);
  const m2 = demarrer();
  m2.taper(t, 0.8);
  const prog2 = m2.ram.slice(0x401, m2.ram[0x2A] | m2.ram[0x2B] << 8);
  verif('.bas : retapé, programme identique', prog.length === prog2.length && prog.every((v, i) => v === prog2[i]), m2);
  m.taper('save "essai"\n', 0.3);
  verif('.bas : depuis un .prg', m.listerBASIC(m.fichiers['prg:essai'].subarray(2)) === t);
  verif('.bas : programme vide', demarrer().programmeEnTexte() === '');
}

{
  // ROTATE : cycle de palette
  const m = demarrer();
  const coul = i => [m.palette[i * 3], m.palette[i * 3 + 1], m.palette[i * 3 + 2]].join(',');
  m.taper('palette 10,1,2,3:palette 11,4,5,6:palette 12,7,8,9:rotate 10,12\n', 0.3);
  verif('ROTATE vers la droite', coul(10) === '7,8,9' && coul(11) === '1,2,3' && coul(12) === '4,5,6', m);
  m.taper('rotate 10,12,-1\n', 0.3);
  verif('ROTATE vers la gauche', coul(10) === '1,2,3' && coul(12) === '7,8,9', m);
  m.taper('rotate 10,12,-5:rotate 10,12,5\n', 0.3);
  verif('ROTATE de plusieurs crans', coul(10) === '1,2,3' && coul(11) === '4,5,6', m);
  const avant = coul(9) + '|' + coul(13), c0 = coul(0), c20 = coul(20);
  m.taper('rotate 0,255,300\n', 0.3);
  verif('ROTATE modulo la plage (300 = 44 crans)', coul(44) === c0, m);
  m.taper('rotate 0,255,-300:rotate 30,40\n', 0.3);
  verif('ROTATE ne touche que la plage', coul(20) === c20, m);
  m.taper('rotate 30,40,-1\n', 0.3);
  verif('ROTATE aller-retour', coul(9) + '|' + coul(13) === avant, m);
  m.taper('rotate 10,9\n', 0.3);
  verif('ROTATE plage vide sans erreur', !m.ecran().includes('ERROR'), m);
  m.taper('rotate 0,256\n', 0.3);
  verif('ROTATE 256 refusé', m.ecran().includes('?ILLEGAL QUANTITY ERROR'), m);
  m.taper('new\n10 rotate 32,255,-2\nlist\n', 0.4);
  verif('ROTATE dans LIST', /10 ROTATE 32,255,-2/.test(m.ecran()), m);
  verif('ROTATE dans .bas', m.programmeEnTexte() === '10 ROTATE 32,255,-2\n', m);
}

{
  // LIST après REM : les lettres accentuées restent des lettres
  const m = demarrer();
  m.taper('10 rem Échap, À, É, ÿ et "guillemets" puis print\n20 print "fin":rem à\nlist\n', 0.5);
  verif('LIST : REM avec accents', m.ecran().includes('10 REM Échap, À, É, π et "guillemets" p\nuis print\n 20 PRINT "fin":REM à'), m);
  m.taper('list\n', 0.4);
  verif('LIST : deux fois de suite, mots-clés toujours écrits', /20 PRINT "fin":REM à\n[\s\S]*20 PRINT "fin":REM à/.test(m.ecran()), m);
}
{
  // tous les exemples tournent sans erreur
  const fs = require('fs'), path = require('path');
  const dossier = path.join(__dirname, '..', 'exemples');
  for (const f of fs.readdirSync(dossier).filter(f => f.endsWith('.bas'))) {
    const m = demarrer();
    m.taper(fs.readFileSync(path.join(dossier, f), 'utf8') + 'run\n', 0.1);
    m.executer(8000000 * 8);
    verif('exemple ' + f + ' sans erreur', !/ERROR/.test(m.ecran()), m);
  }
}

{
  // FADE : fondu entre deux palettes de la mémoire étendue
  const m = demarrer();
  const coul = i => [m.palette[i * 3], m.palette[i * 3 + 1], m.palette[i * 3 + 2]].join(',');
  m.taper('bank 1:for i=0 to 767:poke 32768+i,0:poke 33536+i,200:next\n', 4);
  m.taper('fade 8192,0:?"a"\n', 0.3);
  verif('FADE t=0 : palette A', coul(5) === '0,0,0' && coul(255) === '0,0,0', m);
  m.taper('fade 8192,255\n', 0.3);
  verif('FADE t=255 : palette B', coul(0) === '200,200,200' && coul(255) === '200,200,200', m);
  m.taper('fade 8192,51\n', 0.3);
  verif('FADE t=51 : un cinquième', coul(17) === '40,40,40', m);
  m.taper('fade 8192,256\n', 0.3);
  verif('FADE 256 refusé', m.ecran().includes('?ILLEGAL QUANTITY ERROR'), m);
  m.taper('new\n10 fade 0,128\n', 0.3);
  verif('FADE dans .bas', m.programmeEnTexte() === '10 FADE 0,128\n', m);
}

{
  // les exemples du manuel d'assembleur (doc/assembleur) s'assemblent et font ce qu'annonce le manuel
  const {verifier, EXEMPLES} = require('../doc/assembleur/verifier_exemples.js');
  const erreurs = verifier(false);
  for (const e of erreurs) verif('manuel d\'assembleur : ' + e, false);
  verif('manuel d\'assembleur : ' + EXEMPLES.length + ' exemples', erreurs.length === 0);
}

{
  // BLIT, AREA / AREAFILL, TEXT : vérifiés dans la mémoire vidéo (page 1, sans texte par-dessus)
  const m = demarrer();
  const px = (pg, x, y) => m.vram[pg * 65536 + y * 320 + x];
  m.taper('10 page 0,2:cls 0:box 0,0,9,9,5,1:pset 0,0,7:pset 9,0,0\n20 page 0,1:cls 2\n' +
          '30 blit 2,0,0,10,10,100,50\n40 blit 2,0,0,10,10,200,50,0\n50 blit 2,0,0,10,10,200,100,0,1\n' +
          '60 blit 2,0,0,10,10,-5,-5:blit 2,0,0,10,10,315,195\n' +
          '70 area 10,120:area 110,120:area 60,199:areafill 6\n80 area 150,120:area 250,120:area 200,190:areafill 8,1\n' +
          '90 text 260,10,"É",1,3:text 0,100,"AB",7,1,4\n100 page 0,0\nrun\n', 1);
  verif('BLIT : copie', px(1, 100, 50) === 7 && px(1, 109, 50) === 0 && px(1, 105, 55) === 5, m);
  verif('BLIT : couleur transparente', px(1, 209, 50) === 2 && px(1, 200, 50) === 7, m);
  verif('BLIT : miroir horizontal', px(1, 200, 100) === 2 && px(1, 209, 100) === 7, m);
  verif('BLIT : découpé au bord', px(1, 0, 0) === 5 && px(1, 4, 4) === 5 && px(1, 5, 5) === 2 && px(1, 319, 199) === 5 && px(1, 314, 194) === 2, m);
  verif('AREAFILL : triangle plein', px(1, 60, 150) === 6 && px(1, 10, 120) === 6 && px(1, 9, 120) === 2 && px(1, 109, 120) === 6 && px(1, 110, 120) === 2, m);
  verif('AREAFILL : contour', px(1, 150, 120) === 8 && px(1, 200, 150) === 2 && px(1, 200, 190) === 8, m);
  verif('TEXT : É agrandi 3 fois, accent au-dessus', px(1, 269, 16) === 1 && px(1, 272, 10) === 1 && px(1, 269, 10) === 2 && px(1, 290, 10) === 2, m);
  verif('TEXT : avec fond', px(1, 7, 100) === 4 && px(1, 9, 102) === 7, m);
  verif('TEXT, BLIT, AREA : sans erreur', !/ERROR/.test(m.ecran()), m);
  m.taper('new\n10 blit 0,1,2,3,4,5,6,7,1:area 1,2:areafill 3,1:text 1,2,"x",3\n', 0.4);
  verif('BLIT, AREA, AREAFILL, TEXT dans .bas', m.programmeEnTexte() === '10 BLIT 0,1,2,3,4,5,6,7,1:AREA 1,2:AREAFILL 3,1:TEXT 1,2,"x",3\n', m);
  m.taper('text 0,0,"a",1,9\n', 0.3);
  verif('TEXT : taille 9 refusée', m.ecran().includes('?ILLEGAL QUANTITY ERROR'), m);
}

{
  // RAMP, WIPE, PAINT, MOUSE
  const m = demarrer();
  const col = i => [m.palette[i * 3], m.palette[i * 3 + 1], m.palette[i * 3 + 2]].join(',');
  m.taper('ramp 64,127,0,0,40,120,200,255\n', 0.3);
  verif('RAMP : extrémités et milieu', col(64) === '0,0,40' && col(127) === '120,200,255' && col(95) === '59,98,146', m);
  m.taper('ramp 20,10,9,9,9,1,2,3\n', 0.3);
  verif('RAMP : à l\'envers', col(20) === '9,9,9' && col(10) === '1,2,3', m);
  m.souris.x = 300; m.souris.y = 150; m.souris.boutons = 1;
  m.taper('?mouse(0);mouse(1);mouse(2)\n', 0.3);
  verif('MOUSE', m.ecran().includes(' 300  150  1'), m);
  m.taper('?mouse(3)\n', 0.3);
  verif('MOUSE(3) refusé', m.ecran().includes('?ILLEGAL QUANTITY ERROR'), m);
  m.taper('new\n10 page 0,1:cls 3:circle 160,100,50,5:box 0,0,20,20,5\n15 paint 160,100,7:paint 10,10,9:paint 50,50,8\n20 page 0,0\nrun\n', 0.5);
  const px = (x, y) => m.vram[65536 + y * 320 + x];
  verif('PAINT : intérieur du cercle', px(160, 100) === 7 && px(160, 51) === 7 && px(160, 50) === 5 && px(211, 100) === 8, m);
  verif('PAINT : intérieur du carré, pas au-delà', px(10, 10) === 9 && px(1, 1) === 9 && px(0, 0) === 5 && px(25, 25) === 8, m);
  m.taper('new\n10 page 0,1:cls 0:page 0,0:cls 6:wipe 1,3,25\n20 goto 20\nrun\n', 0.1);
  verif('WIPE : transition en cours', m.volet.actif && m.pageVue === 0, m);
  m.executer(8000000 * 0.25);
  const img = m.imageAffichee();
  verif('WIPE : iris à mi-chemin', img[100 * 320 + 160] === 0 && img[0] === 6, m);
  m.executer(8000000 * 0.4);
  verif('WIPE : page montrée à la fin', !m.volet.actif && m.pageVue === 1, m);
  for (let e = 0; e < 5; e++) {
    Object.assign(m.volet, { de: 0, vers: 1, effet: e, duree: 10, t: 5, actif: true });
    let n = 0; for (const v of m.imageAffichee()) if (v === 0) n++;
    verif('WIPE : effet ' + e + ' à moitié', n > 25000 && n < 39000);
  }
}
{
  const m = demarrer();
  m.taper('wipe 0,5,10\n', 0.3);
  verif('WIPE : effet 5 refusé', m.ecran().includes('?ILLEGAL QUANTITY ERROR'), m);
  m.taper('new\n10 ramp 1,2,3,4,5,6,7,8:wipe 1,2,3:paint 1,2,3:?mouse(0)\n', 0.4);
  verif('RAMP, WIPE, PAINT, MOUSE dans .bas', m.programmeEnTexte() === '10 RAMP 1,2,3,4,5,6,7,8:WIPE 1,2,3:PAINT 1,2,3:PRINTMOUSE(0)\n', m);
}

{
  // CIRCLE et CIRCLE plein, faits par le circuit : exactement les pixels de l'ancienne
  // routine en ROM (empreintes relevées avec elle, page 1, après chaque cercle)
  const crypto = require('crypto');
  const m = demarrer(), cas = [];
  for (const [x, y, r] of [[160,100,0],[160,100,1],[160,100,2],[160,100,3],[100,80,7],[160,100,50],[160,100,99],[160,100,200],[0,0,40],[319,199,33],[-20,50,30],[150,-30,45],[160,100,400],[5,190,12],[200,20,17]])
    for (const f of [0, 1]) cas.push([x, y, r, f]);
  let prog = '10 page 0,1\n', n = 20;
  cas.forEach(([x, y, r, f], i) => { prog += `${n} cls 0:circle ${x},${y},${r},${(i % 250) + 1}${f ? ',1' : ''}:gosub 900\n`; n += 10; });
  prog += '890 page 0,0:end\n900 k=k+1:poke 896,k:wait vbl:wait vbl:return\nrun\n';
  const sommes = []; let der = 0;
  m.surImage = () => { const k = m.ram[896]; if (k !== der) { der = k; sommes.push(crypto.createHash('md5').update(m.vram.subarray(65536, 65536 + 64000)).digest('hex').slice(0, 8)); } };
  m.taper(prog, 0.05); m.executer(8000000 * 3);
  verif('CIRCLE : mêmes pixels que la routine d\'origine', sommes.join(' ') === 'ab9f5390 355fd8c4 a05993ac d54a6d11 dc0f76f4 931ee1db aa420434 59d6a523 869b4963 35a1e4e7 c22cee64 2dfe90f3 8f71c05e ee8d2dd0 cf7cf997 3ed392a7 1c59273f ccd5188b 81fea630 d314bfa4 2539a8ee 3c87bfb7 4d077b5d d891b763 cf7cf997 0daf7ad5 2551553c f532e92e 2f91429a e4b7ce00', m);
}

{
  // LINE et BOX, faits par le circuit : exactement les pixels de l'ancienne routine
  // en ROM (empreintes relevées avec elle) ; un segment très long ne bloque plus
  const crypto = require('crypto');
  const m = demarrer();
  const cas = [[0,0,319,199],[319,0,0,199],[10,10,10,10],[5,100,300,100],[300,50,5,50],[160,-50,160,250],[-100,-30,400,260],[50,180,60,20],[200,10,13,17],[0,0,1,199],[0,199,319,198],[100,100,103,180],[310,5,-20,40],[17,33,250,170]];
  let prog = '10 page 0,1\n', n = 20;
  cas.forEach(([a, b, c, d], i) => { prog += `${n} cls 0:line ${a},${b},${c},${d},${i + 1}:gosub 900\n`; n += 10; });
  cas.forEach(([a, b, c, d], i) => { prog += `${n} cls 0:box ${a},${b},${c},${d},${i + 1}:gosub 900\n`; n += 10; });
  prog += '890 page 0,0:end\n900 k=k+1:poke 896,k:wait vbl:wait vbl:return\nrun\n';
  const sommes = []; let der = 0;
  m.surImage = () => { const k = m.ram[896]; if (k !== der) { der = k; sommes.push(crypto.createHash('md5').update(m.vram.subarray(65536, 65536 + 64000)).digest('hex').slice(0, 8)); } };
  m.taper(prog, 0.05); m.executer(8000000 * 3);
  verif('LINE, BOX : mêmes pixels que la routine d\'origine', sommes.join(' ') === '8bb42424 bf98985b bac1ad6f 4f49dcec 4e5a18b7 a63900b0 20f234b3 3e983dbb 99173b01 934f4ed0 12b99748 23e50ba8 774c7ce7 123451f6 6044ac3c b675d404 bac1ad6f 4f49dcec 4e5a18b7 a63900b0 cf7cf997 4e50f259 25011050 a61ee1ae 80ab1e8e 515dc052 73bd51fa b520779f', m);
  m.surImage = null;
  m.taper('new\nline -8000,100,8000,101,3:print "fini"\n', 0.5);
  verif('LINE : segment très long', m.ecran().includes('\nfini\n'), m);
}

// ---- studio, étape 1a : bus d'événements, page en modules, lecteur et studio
{
  const {Bus} = require('../src/bus.js');
  const b = new Bus(), vu = [];
  const off = b.on('x', d => vu.push('a' + d));
  b.on('x', () => { throw new Error('abonné en panne'); });
  b.on('x', d => vu.push('c' + d));
  b.once('x', d => vu.push('u' + d));
  const err = console.error; console.error = () => {};
  const n1 = b.emit('x', 1); off(); const n2 = b.emit('x', 2);
  console.error = err;
  verif('bus : ordre, erreur isolée, once, désabonnement', vu.join(' ') === 'a1 c1 u1 c2' && n1 === 4 && n2 === 2 && b.emit('rien') === 0);
}
{
  const fs = require('fs'), path = require('path');
  const page = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
  const roles = [...page.matchAll(/<script( data-r65="(lecteur|studio)")?>/g)].map(x => x[2] || '?');
  verif('page : chaque script a un rôle (lecteur ou studio)', roles.length > 10 && !roles.includes('?'), null);
  verif('page : le démarrage est le dernier script', /<script data-r65="lecteur">\n\/\/ ui\/demarrage\.js[\s\S]*?<\/script>\s*<\/body>/.test(page));
  verif('page : plus de src/ui.js', !fs.existsSync(path.join(__dirname, '../src/ui.js')));
}

console.log(ok + ' vérifications réussies, ' + ko + ' échec(s).');
process.exit(ko ? 1 : 0);
