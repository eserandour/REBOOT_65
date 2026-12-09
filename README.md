# REBOOT 65

Version 2026.12.09a. Le numéro de version est dans le fichier `VERSION` : la date, puis une lettre qui avance à chaque nouvelle version du même jour (a, b, c…). Il s'affiche sous le titre de la page ; `node outils/construire.js` le recopie aussi ici.

Ordinateur virtuel 8 bits entièrement libre, dans le navigateur.
Processeur 65C02 à 8 MHz, BASIC Microsoft 6502 1.1 (licence MIT), tout le reste écrit pour REBOOT 65.

Le **manuel** (`manuel.html`) est un guide pas à pas, prêt à mettre en ligne avec la page. Ce fichier-ci est la référence technique.

**Pour l'essayer :** ouvrez `index.html` dans un navigateur, cliquez sur l'écran et tapez, ou choisissez un programme dans le menu « Exemples ». La page est autonome : un seul fichier, sans connexion, sans ROM protégée. Sous le titre, elle donne deux liens : le manuel (`manuel.html`) et le manuel d'assembleur (`doc/assembleur/programmer-en-assembleur.pdf`) ; pour les mettre en ligne, publiez ces deux fichiers (et `doc/images/` pour le manuel) aux mêmes chemins que dans l'archive.

## Ce que fait la machine

- **Le processeur 65C02** complet (jeu WDC, y compris `BBR`/`BBS`, `RMB`/`SMB`, `WAI`, `STP`), cadencé à 8 MHz.
- **Le BASIC Microsoft 6502 1.1** dans sa variante Commodore : celle du PET, qui a donné le BASIC V2 du C64. Il est converti depuis le source publié par Microsoft, vérifié octet par octet, puis légèrement modifié (voir plus bas). Il affiche 31 743 octets libres.
- **L'écran texte** : 40 × 20 caractères de 8 × 10 pixels, dessinés dans l'image de 320 × 200 en 256 couleurs, comme en mode 13h. La police est complète en ISO-8859-15, avec les majuscules accentuées : l'accent est au-dessus et la lettre garde sa hauteur normale.
- **L'éditeur plein écran**, comme sur le C64 : on remonte sur une ligne listée, on la corrige et on tape RETURN. Une ligne logique fait jusqu'à 80 caractères (deux rangées).
- **Le clavier AZERTY**, avec les touches mortes (ê, ë…) et le collage d'un programme entier.
- **Les mots-clés en minuscules** : `print`, `for`… sont reconnus. Le texte entre guillemets, après `REM` et après `DATA` reste tel quel.
- **SAVE "NOM", LOAD "NOM" et VERIFY "NOM"** : les programmes sont gardés dans le navigateur (localStorage).
- **TI et TI$** (horloge à 60 Hz), **RND(0)** branché sur le circuit système, **SYS**, **PEEK**/**POKE**, **WAIT**, **GET**, **STOP** par la touche Échap.
- **Le graphisme (étape 2)** : 21 instructions et deux fonctions ajoutées au BASIC (avec les ajouts ci-dessous), quatre pages d'écran, la palette de 256 couleurs parmi 16,7 millions, le circuit de remplissage et de copie, la synchronisation sur l'image.
- **Le son (étape 3)** : 8 voix (triangle, dent de scie, impulsion, bruit) avec enveloppe et panoramique stéréo, un canal d'échantillons qui lit la mémoire étendue, 5 instructions ajoutées au BASIC. `PRINT CHR$(7)` fait sonner un bip.

- **Images, fichiers et texte (étape 5)** : conversion d'une photo en 256 couleurs et affichage par `SHOW`, fichiers de données (`OPEN`, `PRINT#`, `INPUT#`, `GET#`, `CLOSE`), texte sans fond posé sur une image, manuel.
- **Les outils (étape 4)** : moniteur (mémoire, désassembleur, assembleur ligne à ligne), assembleur 65C02 complet, fichiers par glisser-déposer (programmes `.prg` y compris du C64, sons WAV, fichiers binaires), et création d'une page d'œuvre autonome à publier.
- **Sprites, polygones pleins, texte au pixel près** (repris du moteur graphique DOS d'ENTROPIE) : `BLIT` copie un rectangle avec couleur transparente et miroirs, `AREA` et `AREAFILL` remplissent des polygones, `TEXT` écrit au pixel près et agrandit les lettres ; trois circuits les font.
- **Dégradés, transitions, souris, remplissage** : `RAMP` fait un dégradé de palette, `WIPE` passe d'une page à l'autre par cinq effets (fondu par pixels, volets, iris, rideau) pendant que le programme continue, `MOUSE(n)` lit la souris ou le doigt, `PAINT` remplit une zone comme un pot de peinture.
- **Sauver l'état, reprendre un état, enregistrer une vidéo** : la machine entière se fige dans un fichier `.r65` et repart exactement au même point ; l'écran et le son s'enregistrent en vidéo.

## Instructions graphiques

L'écran est une image de 320 × 200 pixels, un octet par pixel (numéro de couleur 0-255), comme en mode 13h. Le point (0,0) est en haut à gauche, le point (319,199) en bas à droite. Les coordonnées vont de -8192 à 8191 : ce qui sort de l'écran n'est simplement pas dessiné. Le texte s'écrit dans la même image.

L'image est affichée en 16/10, avec des pixels carrés, comme sur un écran plat d'aujourd'hui : un carré de 60 × 60 pixels est carré à l'écran et `CIRCLE` trace des cercles ronds. Dans la page, l'écran fait 960 × 600 points, exactement 3 fois 320 × 200 (moins si la fenêtre est étroite) ; l'image y est dessinée en 1920 × 1200 (6 fois), ce qui reste exact sur les écrans haute densité et en plein écran sur un moniteur 1920 × 1200. (Sur les moniteurs cathodiques 4/3 de l'époque, le même 320 × 200 donnait des pixels 1,2 fois plus hauts que larges ; REBOOT 65 ne reproduit pas cette déformation.)

### Dessin

| Instruction | Effet |
|---|---|
| `CLS` ou `CLS fond` | efface la page de dessin (avec la couleur `fond`, qui devient le fond du texte) et ramène le curseur en haut |
| `PSET x,y,c` | allume le pixel (x,y) en couleur c |
| `LINE x1,y1,x2,y2,c` | trace un segment (algorithme de Bresenham, fait d'un coup par le circuit des polygones : 1 cycle par pixel) |
| `BOX x1,y1,x2,y2,c` | trace un rectangle (quatre segments) ; `BOX x1,y1,x2,y2,c,1` le remplit (par le circuit de remplissage, très rapide) |
| `CIRCLE x,y,r,c` | trace un cercle de centre (x,y) et de rayon r (en pixels de largeur), rond à l'écran ; `CIRCLE x,y,r,c,1` trace un disque plein. Fait d'un coup par le circuit des polygones (1 cycle par pixel posé, plus 4 par pas de l'algorithme : un disque qui couvre l'écran prend 8 ms) : on ne voit jamais un cercle à moitié tracé |
| `AREA x,y` | ajoute un sommet au polygone en cours (256 au plus) |
| `AREAFILL c` ou `AREAFILL c,1` | remplit le polygone de la couleur c (règle du centre des pixels, pair-impair : deux polygones voisins se touchent sans couture et sans recouvrement), ou en trace seulement le contour avec `,1` ; la liste des sommets est ensuite vidée. Comme dans l'AmigaBASIC |
| `PAINT x,y,c` | **pot de peinture** : remplit de la couleur c la zone de même couleur qui entoure (x,y) (voisins haut, bas, gauche et droite) sur la page de dessin |
| `BLIT page,sx,sy,l,h,x,y` | **sprites** : copie le rectangle de l × h pixels dont le coin est (sx,sy) sur la page source vers (x,y) sur la page de dessin, découpé au bord de l'écran ; `BLIT …,x,y,c` ne copie pas les pixels de la couleur c (transparente), `BLIT …,x,y,c,m` les retourne (m : 1 miroir horizontal, 2 vertical, 3 les deux). On range ses dessins (« feuille de sprites ») sur une page cachée, par exemple la page 3, ou une image par `SHOW n,3,0` |

### Texte

| Instruction | Effet |
|---|---|
| `COLOR encre` ou `COLOR encre,fond` | couleurs du texte ; `COLOR encre,fond,1` écrit sans fond (seuls les traits des lettres sont posés, l'image reste visible), `COLOR encre,fond,0` revient au texte normal |
| `LOCATE colonne,rangée` | place le curseur de texte (0-39, 0-19) |
| `TEXT x,y,chaîne,c` | écrit la chaîne au pixel près, sans fond, en couleur c, sans bouger le curseur ; `TEXT x,y,chaîne,c,t` l'agrandit t fois (1 à 8 : 8 × 10 pixels par caractère à la taille 1, 16 × 20 à la taille 2…), `TEXT x,y,chaîne,c,t,f` avec un fond de couleur f. Une chaîne de n caractères fait 8 × n × t pixels de large : `TEXT 160-LEN(T$)*4,Y,T$,C` la centre exactement |

### Couleurs

| Instruction | Effet |
|---|---|
| `PALETTE n,r,v,b` | donne à la couleur n les composantes rouge, vert, bleu (0-255 chacune) ; l'effet est immédiat sur tout l'écran |
| `RAMP a,b,r1,v1,b1,r2,v2,b2` | **dégradé de palette** : les couleurs a à b passent régulièrement de (r1,v1,b1) à (r2,v2,b2), extrémités comprises ; a peut être plus grand que b |
| `ROTATE a,b` ou `ROTATE a,b,pas` | cycle de palette : fait tourner les couleurs a à b (0-255) d'un cran, ou de `pas` crans (-8192 à 8191 ; négatif : dans l'autre sens) ; la couleur qui sort d'un bout revient à l'autre. Fait par le circuit de copie, en 3 cycles par couleur |
| `FADE adresse,t` | fondu de palette : mélange deux palettes rangées en mémoire étendue, A à `adresse` et B juste après (`adresse` + 768), 768 octets chacune (rouge, vert, bleu des couleurs 0 à 255) ; `t` = 0 donne A, `t` = 255 donne B. Fait par le circuit de copie (1 536 cycles, 0,2 ms) |

### Pages et images

| Instruction | Effet |
|---|---|
| `PAGE vue` ou `PAGE vue,dessin` | choisit la page affichée et la page où l'on dessine (0 à 3) |
| `COPY source,destination` | copie une page entière sur une autre (8 millisecondes : 64 000 octets au rythme du circuit) |
| `WIPE page,effet,durée` | **transition** : montre peu à peu la page à la place de la page affichée, en `durée` images (50 par seconde, 0 à 8191), puis elle devient la page affichée. Le programme continue pendant ce temps (il peut dessiner ailleurs ou jouer de la musique) ; `PEEK(65261)` vaut 1 tant que la transition dure, `PAGE` l'interrompt. Effets : 0 fondu par pixels, 1 volet vers la droite, 2 volet vers le bas, 3 iris, 4 rideau qui s'ouvre du centre. En mode direct, la page du texte revient dès que BASIC attend une ligne : `WIPE` sert dans les programmes |
| `SHOW n` | affiche l'image n (0-31) rangée en mémoire étendue, avec sa palette ; `SHOW n,page` sur une autre page ; `SHOW n,page,0` garde la palette actuelle |
| `WAIT VBL` | attend le début de l'image suivante (50 images par seconde) |

### Mémoire étendue

| Instruction | Effet |
|---|---|
| `BANK n` | choisit la banque de mémoire étendue (0-255) visible en `$8000-$9FFF` |

### Fonctions

| Fonction | Effet |
|---|---|
| `POINT(x,y)` | fonction : couleur du pixel, -1 hors de l'écran |
| `MOUSE(n)` | fonction : la souris (ou le doigt sur un écran tactile) au-dessus de l'écran : `MOUSE(0)` x (0-319), `MOUSE(1)` y (0-199), `MOUSE(2)` boutons (1 gauche ou doigt posé, 2 droit, 4 milieu ; additionnés) |

**Animer sans scintillement :** dessinez sur une page cachée, puis montrez-la au début d'une image :

```
10 cls 0:d=1
20 page 1-d,d:box 0,0,319,199,0,1:rem effacer la page cachee
30 circle 160,100,rnd(1)*100,rnd(1)*255
40 wait vbl:page d:d=1-d:goto 20
```

Quand le BASIC attend une ligne (READY., INPUT), la page où s'écrit le texte est affichée : après un STOP, on voit donc toujours le message.

Les nouveaux mots sont des mots-clés : une variable ne peut plus s'appeler `BOX`, `PAGE` ou `LINE`, ni contenir ces mots en tête (comme `FOR` ou `TO` sur le C64). Leurs jetons ($CC à $E8, avec le son, SHOW, ROTATE, FADE, BLIT, AREAFILL, AREA, TEXT, RAMP, WIPE, PAINT et MOUSE) viennent après ceux du BASIC d'origine, qui ne changent pas.

## Images

Une image déposée sur la page (PNG, JPG, GIF, WebP…) ouvre une fenêtre de conversion : 320 × 200 pixels carrés, en gardant les proportions de la photo (recadrée pour remplir l'écran, ou entière avec des bandes noires), 256 couleurs, avec ou sans tramage de Floyd-Steinberg. Les 16 premières couleurs restent celles de la machine (texte, dessin) ; 240 couleurs sont choisies pour l'image par coupe médiane.

L'image est rangée dans un des 32 emplacements de la mémoire étendue : emplacement n à l'adresse n × 65 536 (banques 8n à 8n + 7), avec 768 octets de palette (rouge, vert, bleu pour les couleurs 0 à 255) suivis des 64 000 pixels. `SHOW n` copie la palette puis les pixels par le circuit de copie (commandes 7 et 3). Pour publier une œuvre avec ses images, incluez la mémoire étendue qui les contient (la fenêtre de publication propose d'office toute la partie utilisée).

## Instructions sonores

Le son démarre au premier clic ou à la première touche (les navigateurs l'exigent). Le bouton « Son » le coupe ou le rétablit.

| Instruction | Effet |
|---|---|
| `SOUND voix,fréquence` | joue une note sur la voix 0 à 7 ; fréquence en hertz (jusqu'à 16 383) ; `SOUND voix,0` relâche la note |
| `SOUND voix,fréquence,durée` | idem, la note est relâchée après `durée` images (1/50 s) ; le programme continue pendant ce temps |
| `ENVELOPE voix,a,d,s,r` | enveloppe : attaque, déclin, maintien, relâchement (0-15 chacun, comme sur le SID du C64) |
| `WAVE voix,forme` ou `WAVE voix,forme,largeur` | forme : 0 triangle, 1 dent de scie, 2 impulsion, 3 bruit ; largeur de l'impulsion 0-255 (128 = carré) |
| `VOLUME voix,volume` ou `VOLUME voix,volume,panoramique` | volume 0-255 ; panoramique 0 à gauche, 128 au centre, 255 à droite |
| `SAMPLE début,longueur,fréquence` | joue `longueur` octets de la mémoire étendue (adresse 0 à 2 097 151) à `fréquence` hertz ; un `,1` de plus le joue en boucle ; `SAMPLE 0,0,0` l'arrête |

Durées de l'enveloppe (valeurs 0 à 15) : attaque de 2 ms à 8 s ; déclin et relâchement de 6 ms à 24 s, comme sur le SID.

Réglages au démarrage : impulsion carrée, attaque 1, déclin 4, maintien 10, relâchement 6, volume 200, au centre.

Un échantillon est fait d'octets non signés (128 = silence). On peut l'écrire avec `BANK` et `POKE` : la mémoire étendue commence à l'adresse 0 de la banque 0, visible en `$8000`. L'adresse donnée à `SAMPLE` est donc `banque × 8192 + (adresse POKE - 32768)`. L'exemple `sons` fabrique une période de sinus de 64 octets et la joue en boucle à 28 160 Hz, ce qui donne un la à 440 Hz.

Les exemples sont dans `exemples/` et dans le menu de la page : `cycle` (la scène 4 du moteur DOS : les 256 couleurs en grille de carrés, 1 s fixe, 5 s de cycle vers la droite, 5 s vers la gauche, 3 s de fondu vers une palette rouge, à 35 images par seconde), `police` (la scène 5 du moteur DOS : six écrans de 6 s avec fondus, tables des caractères 32-127 et 160-255, inverse, majuscules accentuées en taille 2 entre des lignes de repère, tailles 3 et 4 par `TEXT`, texte sans fond sur un dégradé), `primitives` (d'après la scène 9 : spirale de lignes, qix, polygones pleins par `AREA`, tunnel de disques pleins, ronds dans l'eau, avec `ROTATE` et des fondus `FADE`, titres centrés par `TEXT`), `sprites` (un aquarium : un poisson dessiné une fois sur la page 3, six copies par `BLIT` avec transparence et miroir quand il change de sens, sur un décor recopié par `COPY`), `transitions` (les cinq effets de `WIPE` entre deux pages qui se préparent en cachette : des paysages en dégradés `RAMP` et des vitraux remplis par `PAINT`), `dessin` (dessiner à la souris ou au doigt : `MOUSE`, `LINE`, `PAINT`), `musique` (Au clair de la lune à deux voix), `sons` (bruit, sirène, échantillon).

## Moniteur

Le bouton **Moniteur** ouvre une ligne de commande sous l'écran. Elle fait partie de la page web, comme le moniteur d'un émulateur, et agit sur la machine en marche, même pendant qu'un programme tourne :

| Commande | Effet |
|---|---|
| `m [début] [fin]` | afficher la mémoire (8 octets par ligne, avec les caractères) |
| `x [début] [fin]` | afficher la mémoire étendue (adresses de 0 à 1FFFFF) |
| `d [début] [fin]` | désassembler (jeu complet du 65C02) |
| `a adresse instruction` | assembler une instruction, par exemple `a 0380 LDA #$41` ; la ligne suivante est préparée |
| `: adresse octets` | écrire des octets, par exemple `: 0380 A9 41 60` |
| `f début fin valeur` | remplir |
| `r` | registres du processeur |
| `g adresse` | lancer : tape `SYS adresse` dans le BASIC |
| `h` | aide |

Les nombres sont en hexadécimal (le `$` est facultatif) ; en décimal, précédez-les de `#`. Les flèches haut et bas rappellent les commandes précédentes. Le moniteur ne lit pas les registres `$FE00-$FEFF` (ce qui déclencherait leurs effets) et n'écrit pas dans la ROM.

Le moniteur et l'assembleur ci-dessous ne prennent pas de mémoire dans REBOOT 65.

## Assembleur

Le bouton **Assembleur** ouvre un éditeur de source 65C02, avec un exemple. « Assembler et charger » assemble le source et place le code en mémoire ; les erreurs sont signalées avec leur numéro de ligne, puis la table des symboles est affichée.

La syntaxe est celle de `outils/asm65.js` : étiquettes suivies de `:`, constantes `NOM = valeur`, `* = adresse`, `.byte`, `.word`, `.text "…"` (accents compris), `.res`, `.align` ; nombres `$hex`, `%binaire`, décimal, `'c'` ; `<` et `>` pour l'octet bas et l'octet haut.

**Où placer le code machine ?** Le BASIC utilise toute la mémoire de `$0400` à `$7FFF` (les chaînes partent du haut). Le plus simple est de mettre le code dans une banque de mémoire étendue que le BASIC n'utilise pas, par exemple la 255, en `$8000-$9FFF` : le champ « Banque » de l'assembleur indique dans quelle banque charger ce qui est assemblé à ces adresses, puis on lance par `BANK 255:SYS 32768`. Pour de petites routines, la zone `$0380-$03FF` de la page 3 est libre.

## Fichiers

Le bouton **Fichiers** liste les fichiers gardés dans le navigateur, avec pour chacun : LOAD (tape `LOAD "NOM"`), Télécharger `.prg`, Télécharger `.bas` (programmes BASIC), Supprimer. `LOAD` ne tient pas compte des majuscules dans le nom.

En dessous, la partie **En mémoire étendue** liste les images converties, les sons et les fichiers chargés en mémoire étendue, sous le nom du fichier d'origine. Ils sont gardés dans le navigateur (clés `reboot65:et:NOM`) : après un rechargement de la page, la mémoire étendue est vide, mais un clic les y remet. Pour une image : **SHOW n** (remet l'image dans son emplacement et tape `SHOW n`) et **Télécharger .png** ; pour un son : **Écouter** (remet le son et tape la commande `SAMPLE`) et **Télécharger .wav** ; pour un autre fichier : **Remettre en mémoire** et **Télécharger**. **Supprimer** retire l'entrée de la liste sans effacer la mémoire étendue. Un nouveau chargement qui recouvre la même zone remplace l'ancien. Un fichier trop gros pour la place du navigateur (environ 5 Mo pour tout le site) reste dans la liste jusqu'à la fermeture de la page, avec une mention.

Le bouton **Enregistrer en .bas** (sous l'écran) enregistre sur l'ordinateur le programme en mémoire, sans passer par `SAVE` : un fichier texte en UTF-8, une ligne par ligne de programme, mots-clés en majuscules comme dans `LIST`, accents et `π` compris. Les mots-clés sont lus dans les tables de la ROM (`RESLST`, puis `XRESLST`) ; après `REM` et `DATA`, le texte est recopié tel quel, comme le BASIC l'a rangé. Ce fichier se relit par « Coller un programme » ou en le déposant sur la page, et redonne exactement le même programme. En JavaScript : `m.programmeEnTexte()` et `m.listerBASIC(octets)`.

On peut **déposer un fichier sur la page** (ou utiliser « Importer un fichier… ») :

- `.prg` : rangé dans les fichiers puis chargé par `LOAD`. Les programmes BASIC du C64 se chargent aussi (les jetons sont les mêmes) ; ceux qui utilisent `POKE` et `SYS` vers les circuits du C64 ne fonctionneront pas.
- `.seq` : rangé comme fichier de données.
- `.bas` ou `.txt` : ouvre la fenêtre « Coller un programme ».
- Une image (`.png`, `.jpg`…) : ouvre la fenêtre de conversion (voir Images).
- `.s` ou `.asm` : ouvre le source dans l'assembleur.
- Un son (`.wav`, `.mp3`, `.ogg`…) : converti en mono, 8 bits, à la fréquence choisie (8 000 à 32 000 Hz), puis placé en mémoire étendue à l'adresse choisie. La fenêtre donne la commande `SAMPLE` à taper. 2 Mo contiennent environ 3 minutes à 11 025 Hz.
- Tout autre fichier : copié tel quel en mémoire étendue (images, données).

## Fichiers de données

Comme sur le C64, avec le périphérique 8 pour les fichiers du navigateur :

```
10 OPEN 2,8,2,"NOTES,W"         écriture (",A" : ajout à la fin ; rien : lecture)
20 PRINT#2,"UNE LIGNE"
30 CLOSE 2
40 OPEN 1,8,2,"NOTES"
50 INPUT#1,A$:PRINT A$:IF ST=0 THEN 50
60 CLOSE 1
```

- `OPEN numéro[,périphérique[,secondaire]][,"NOM[,W|,A][,P]"]` : numéro logique 1-255, périphérique 8 (fichiers, par défaut), 3 (écran) ou 0 (clavier). `,W` écrit, `,A` ajoute, sinon lecture ; `,P` désigne un fichier programme au lieu d'un fichier de données. Dix fichiers au plus sont ouverts en même temps.
- `PRINT#`, `INPUT#`, `GET#` et `CMD` utilisent le numéro logique ; `CLOSE numéro` ferme (et enregistre un fichier écrit). `RUN`, `CLR` et `NEW` ferment tous les fichiers.
- `ST` vaut 64 quand la fin du fichier est atteinte. Comme sur le C64, `INPUT#` et `GET#` ne sont pas permis en mode direct.
- Erreurs : `?FILE NOT FOUND`, `?FILE OPEN`, `?FILE NOT OPEN`, `?TOO MANY FILES`, `?DEVICE NOT PRESENT`, `?NOT INPUT FILE`, `?NOT OUTPUT FILE`.

Les fichiers de données sont rangés à part des programmes ; le panneau Fichiers les montre (« données ») et les télécharge en `.seq`. Un `.seq` déposé sur la page devient un fichier de données.

## Sauver l'état, reprendre un état

**Sauver l'état** enregistre toute la machine dans un fichier `reboot65-etat-AAAAMMJJ-HHMMSS.r65` : processeur, mémoire vive, mémoire étendue, mémoire vidéo, palette, registres des circuits, console (texte, couleurs, curseur, ligne en cours de saisie), son (registres, enveloppes, échantillon en cours), touches en attente et fichiers de données ouverts. **Reprendre un état** (ou un `.r65` déposé sur la page) remet la machine exactement où elle en était, programme en cours compris : la suite est identique, cycle pour cycle. Les programmes et fichiers rangés dans le navigateur (SAVE, fichiers de données fermés) ne font pas partie de l'état.

Format : les 4 octets `R65E`, la longueur de l'en-tête sur 4 octets (octet bas d'abord), l'en-tête en JSON (UTF-8), puis la mémoire vive (32 768 octets), la mémoire étendue (2 097 152 octets) et la mémoire vidéo (262 144 octets). La page compresse le tout en gzip (le plus souvent quelques dizaines de Ko). L'en-tête contient une signature de la ROM : si l'état vient d'une autre version de REBOOT 65, la page prévient avant de le reprendre, car le programme en cours peut ne pas repartir correctement. En JavaScript : `m.sauverEtat()` et `m.chargerEtat(octets)`.

## Enregistrer une vidéo

**Enregistrer une vidéo** filme l'écran et le son de la machine en **1280 × 800** (16/10, pixels carrés : chaque pixel de la machine devient un carré net de 4 × 4), à **50 images par seconde** (une image de la vidéo pour chaque image de la machine, même si l'écran de l'ordinateur tourne à 60 Hz), à 8 Mbit/s, environ 60 Mo la minute ; le même bouton arrête l'enregistrement et télécharge le fichier `reboot65-video-AAAAMMJJ-HHMMSS`. Le format est MP4 (H.264) quand le navigateur sait le produire (Chrome, Edge, Safari récents), sinon WebM. Le son est enregistré tel qu'on l'entend : coupé par le bouton **Son**, il est coupé dans la vidéo. L'onglet doit rester visible pendant l'enregistrement.

**Affichage :** l'image montrée (à l'écran comme dans la vidéo) est celle de la machine au début de chaque image, comme sur un vrai écran au retour de trame : on ne voit jamais un dessin à moitié fait. Un écran d'ordinateur à 60 Hz montre 60 images par seconde pour 50 images de la machine : une image sur cinq y reste affichée deux fois, ce qui peut se sentir dans un défilement rapide (comme un jeu PAL sur un écran 60 Hz) ; la vidéo, elle, est régulière.

## Publier une œuvre

Le bouton **Publier…** crée une page HTML autonome, à déposer sur un site, qui contient la machine et le programme BASIC en mémoire. Options : titre de la page, lancement au premier clic (le clic autorise aussi le son), écran seul (sans boutons ni aide, l'image occupe toute la fenêtre), et une partie de la mémoire étendue à inclure (pour les sons et les données).

La page publiée affiche « Cliquez pour commencer », puis démarre la machine, place le programme et tape `RUN`. C'est le **lecteur** : la machine sans les outils de création (exemples, coller un programme, moniteur, assembleur, fichiers, publication), soit environ 125 Ko au lieu de 200 Ko. Si l'option « écran seul » n'est pas cochée, elle garde les boutons Son, Sauver l'état, Reprendre un état, Enregistrer une vidéo et Réinitialiser.

## Organisation de la page (studio et lecteur)

Depuis la version 2026.12.09a, la page est faite de modules (`src/ui/`), chargés dans cet ordre par `outils/construire.js`. Chacun est marqué dans `index.html` par `data-r65="lecteur"` ou `data-r65="studio"` : le **lecteur** est ce que garde une œuvre publiée, le **studio** est retiré. Dans le modèle `src/index.html`, les éléments réservés au studio portent l'attribut `data-studio`.

| Module | Rôle | Partie |
|---|---|---|
| `src/bus.js` | bus d'événements (`on`, `once`, `off`, `emit`) | lecteur |
| `ui/noyau.js` | la machine, le bus, les outils communs (`window.R65UI`), les fichiers du navigateur | lecteur |
| `ui/entrees.js` | clavier, collage, souris et toucher | lecteur |
| `ui/son.js` | sortie du son | lecteur |
| `ui/affichage.js` | l'écran, au retour de trame | lecteur |
| `ui/video.js` | enregistrer une vidéo | lecteur |
| `ui/etat.js` | sauver et reprendre un état | lecteur |
| `ui/oeuvre.js` | démarrage d'une œuvre publiée | lecteur |
| `ui/programmes.js` | coller un programme, exemples, enregistrer en .bas | studio |
| `ui/outils.js` | panneaux, moniteur, assembleur | studio |
| `ui/fichiers.js` | panneau Fichiers, mémoire étendue, import, conversion d'images | studio |
| `ui/publier.js` | publier une œuvre (fabrique le lecteur) | studio |
| `ui/demarrage.js` | réinitialiser, boucle d'exécution, démarrage (toujours le dernier) | lecteur |

Les modules ne s'appellent pas directement pour être prévenus d'un changement : ils passent par le bus (`window.R65UI.bus`). Événements : `machine:image` (une image de la machine est prête, 50 fois par seconde ; donnée `{img, pal, n}`), `machine:reset`, `etat:repris` (donnée : l'en-tête de l'état), `fichiers:change`, `panneau:ouvert` (donnée : l'identifiant du panneau), `page:prete`. Le bus fonctionne aussi dans Node ; c'est lui que le Project Manager, le Demo Sequencer et les ateliers utiliseront.

## Clavier

| Touche du PC | Effet |
|---|---|
| Entrée | RETURN |
| Retour arrière | DEL (efface à gauche) |
| Suppr | efface le caractère sous le curseur |
| Inser | INST (ouvre une case) |
| Flèches | déplacent le curseur |
| ↖ (Début) | HOME ; avec Maj : efface l'écran |
| Échap | STOP (interrompt le programme) |
| Ctrl+V | colle un programme (les lignes sont tapées une à une) |

Le bouton **« Coller un programme »** ouvre une fenêtre : on y colle ou on y tape un programme, ou on ouvre un fichier `.bas` ou `.txt` (UTF-8 ou ISO-8859-15). Deux cases à cocher : redémarrer la machine avant (efface le programme en mémoire), lancer le programme ensuite (RUN). La fenêtre prévient si une ligne dépasse 80 caractères.

`PRINT CHR$(n)` accepte les codes de contrôle du C64 : 147 efface l'écran, 19 HOME, 17/145/29/157 déplacent le curseur, 18/146 inverse oui/non, 20 DEL, 148 INST, et les 16 codes de couleur (5 blanc, 28 rouge, 30 vert, 31 bleu, 144 noir, 158 jaune, etc.).

## Carte mémoire

| Adresses | Contenu |
|---|---|
| `$0000-$00FF` | page zéro (BASIC jusqu'à `$8C`, KERNAL : `$8D-$8F` horloge TI, `$96` ST, `$C6` colonne, `$FB-$FE` KERNAL) |
| `$0100-$01FF` | pile |
| `$0200-$02FF` | tampon de saisie du BASIC |
| `$0300-$03FF` | variables du KERNAL et du graphisme |
| `$0400-$7FFF` | programme et variables BASIC (31 743 octets) |
| `$8000-$9FFF` | fenêtre de 8 Ko sur la mémoire étendue (2 Mo = 256 banques) |
| `$A000-$BFFF` | fenêtre de 8 Ko sur la mémoire vidéo (256 Ko = 32 tranches) |
| `$C000-$E237` | BASIC (ROM) |
| `$E300-$E800` | KERNAL (ROM) |
| `$EA00-$F2C5` | graphisme (ROM) |
| `$F2C6-$F7FF` | libre |
| `$F800-$F9F1` | son (ROM) ; le reste jusqu'à `$FDFF` est libre pour la suite |
| `$FE00-$FEFF` | registres des circuits |
| `$FFC0-$FFFF` | table de sauts du KERNAL et vecteurs |

Mémoire vidéo : quatre pages de 64 Ko, la page n commence à l'adresse n × 65 536 ($n0000) ; ses 64 000 premiers octets sont l'image, les 1 536 suivants sont libres. Un pixel = un octet = un numéro de couleur, adresse = page × 65 536 + y × 320 + x : dans une page, l'adresse tient sur 16 bits, comme en mode 13h. Dans la fenêtre `$A000`, la page n occupe les tranches 8n à 8n + 7.

## Registres ($FE00-$FEFF)

| Adresse | Rôle |
|---|---|
| `$FE00` | banque de mémoire étendue visible en `$8000` (0-255) |
| `$FE01` | tranche de mémoire vidéo visible en `$A000` (0-31) |
| `$FE02` | interruptions en attente (bit 0 horloge 60 Hz, bit 1 image 50 Hz) ; écrire 1 acquitte |
| `$FE03` | interruptions autorisées (même codage) |
| `$FE04-$FE06` | compteur de cycles (octets bas, moyen, haut) |
| `$FE07-$FE0A` | octets au hasard |
| `$FE0F` | identifiant de la machine : `$65` |
| `$FE10` | console : écrire un caractère |
| `$FE11` / `$FE12` | colonne (0-39) / rangée (0-19) du curseur |
| `$FE13` / `$FE14` | couleur de l'encre / du fond (0-255) |
| `$FE15` | bit 0 curseur visible, bit 1 inverse, bit 2 texte sans fond |
| `$FE16` | écrire 1 : saisir une ligne ; lire : bit 7 ligne prête, bit 6 saisie en cours |
| `$FE17` | caractère suivant de la ligne saisie (13 à la fin) |
| `$FE18` | caractère sous le curseur |
| `$FE20` | clavier : touche suivante (0 si aucune) |
| `$FE21` | clavier : nombre de touches en attente |
| `$FE22` | clavier : 1 si STOP a été pressée (la lecture remet à 0) |
| `$FE23` | clavier : écrire pour vider le tampon |
| `$FE30` / `$FE31` | page affichée / page où dessine la console (0-3) |
| `$FE32-$FE34` | adresse en mémoire vidéo (3 octets, 0-262 143) |
| `$FE35` | donnée en mémoire vidéo ; l'adresse avance de 1 à chaque accès |
| `$FE36` | numéro de couleur de la palette (remet la composante à rouge) |
| `$FE37` | composante de la palette : rouge, vert, bleu, puis couleur suivante (0-255 chacune) |
| `$FE40-$FE46` | fichiers : nom, commande, début, fin, état (utilisés par LOAD/SAVE) |
| `$FE48` | fichiers de données : numéro logique du canal |
| `$FE49` | commande : 1 ouvrir en lecture, 2 en écriture, 3 en ajout (fichier de données), 4 lecture, 5 écriture (fichier programme), 8 fermer ; le nom est donné en `$FE40` |
| `$FE4A` | octet suivant du canal (lecture ou écriture) |
| `$FE4B` | état : 0 bon, 1 introuvable, 3 erreur, 64 fin du fichier |
| `$FE50-$FE52` | circuit de copie : adresse de destination (3 octets) |
| `$FE53-$FE55` | circuit de copie : adresse source (3 octets) |
| `$FE56-$FE58` | circuit de copie : longueur (3 octets) |
| `$FE59` | circuit de copie : valeur de remplissage |
| `$FE5A` | circuit de copie : écrire la commande. 1 remplir la mémoire vidéo, 2 copier vidéo → vidéo, 3 copier étendue → vidéo, 4 copier vidéo → étendue, 5 remplir la mémoire étendue, 6 copier étendue → étendue, 7 copier étendue → palette (la destination est un octet de la palette, 0-767), 8 faire tourner les couleurs de la palette (destination = première couleur, source = dernière, longueur = nombre de crans, signé sur 16 bits ; 3 cycles par couleur), 9 fondu de palette (source = palette A en mémoire étendue, B la suit à source + 768 ; destination = premier octet de la palette ; valeur = t, 0-255 ; palette = A + (B − A) × t / 255 ; 2 cycles par octet). Le circuit traite un octet par cycle ; le processeur attend la fin. |
| `$FE60-$FE9F` | son : 8 voix de 8 registres (voix n en `$FE60 + 8n`) : +0/+1 fréquence en quarts de hertz, +2 contrôle (bits 0-1 forme, bit 7 porte : 1 note tenue, 0 relâchement), +3 largeur d'impulsion, +4 attaque/déclin, +5 maintien/relâchement, +6 volume, +7 panoramique |
| `$FEA0-$FEAA` | échantillons : +0-+2 début, +3-+5 longueur, +6/+7 fréquence en Hz, +8 volume, +9 panoramique, +10 contrôle (bit 0 lecture, bit 1 boucle ; en lecture, bit 0 = en cours) |
| `$FEB0` | volume général (255 au démarrage) |
| `$FEC0-$FEC2` | copie de rectangle : adresse source (3 octets ; en mémoire vidéo, ou étendue si le bit 0 du mode est à 1) |
| `$FEC3` | copie de rectangle : mode (bit 0 source en mémoire étendue, bit 1 transparence, bit 2 miroir horizontal, bit 3 miroir vertical) |
| `$FEC4/$FEC5` | copie de rectangle : largeur d'une ligne de la source en octets (320 pour une page ; 0 = la largeur du rectangle) |
| `$FEC6/$FEC7`, `$FEC8/$FEC9` | largeur et hauteur du rectangle |
| `$FECA/$FECB`, `$FECC/$FECD` | x et y de destination sur la page de dessin (signés) |
| `$FECE` | couleur transparente |
| `$FECF` | écrire 1 : copier (1 cycle par pixel) |
| `$FED0/$FED1`, `$FED2/$FED3` | polygone : x et y du sommet (signés) |
| `$FED4` | polygone : 1 ajouter le sommet, 2 remplir, 3 tracer le contour, 4 vider la liste, 5 pot de peinture (voir plus bas), 6 cercle, 7 disque plein (centre `$FED0-$FED3`, rayon `$FED7/$FED8`, couleur `$FED5` ; algorithme du point milieu, celui de `CIRCLE` et de GCERCLE), 8 segment de `$FED0-$FED3` à `$FED9-$FEDC` (Bresenham, celui de `LINE` et de GLINE) |
| `$FED5` | polygone : couleur ; `$FED6` (lecture) : nombre de sommets |
| `$FED7/$FED8` | rayon d'un cercle (signé ; négatif : rien n'est tracé) |
| `$FED9/$FEDA`, `$FEDB/$FEDC` | x et y de l'autre extrémité d'un segment (signés) |
| `$FEE0/$FEE1`, `$FEE2/$FEE3` | texte : x et y (signés ; x avance après chaque caractère) |
| `$FEE4` / `$FEE5` | texte : encre / fond |
| `$FEE6` / `$FEE7` | texte : mode (bit 0 sans fond) / taille (1 à 8) |
| `$FEE8` | texte : écrire un caractère (ISO-8859-15 ; les codes de contrôle sont ignorés) |
| `$FEE9` / `$FEEA` | transition : page à montrer (0-3) / effet (0-4) |
| `$FEEB/$FEEC` | transition : durée en images |
| `$FEED` | transition : écrire 1 la lance, 0 l'arrête ; en lecture, 1 pendant la transition. Écrire la page affichée en `$FE30` l'interrompt aussi |
| `$FEF0` / `$FEF1` | dégradé : première et dernière couleur |
| `$FEF2-$FEF4` / `$FEF5-$FEF7` | dégradé : rouge, vert, bleu de départ / d'arrivée |
| `$FEFF` | dégradé : écrire 1 le fait (3 cycles par couleur) |
| `$FEF8/$FEF9`, `$FEFA`, `$FEFB` (lecture) | souris : x, y, boutons |
| `$FED4` = 5 | pot de peinture : remplit autour du sommet `$FED0-$FED3` avec la couleur `$FED5` (3 cycles par pixel) |

Exemple : `POKE 65078,6:POKE 65079,255:POKE 65079,128:POKE 65079,0` change la couleur 6 (le fond) en orange.

### Palette de départ

0-15 : les 16 couleurs du C64, dans le même ordre (0 noir, 1 blanc, 2 rouge, 3 cyan, 4 violet, 5 vert, 6 bleu, 7 jaune, 8 orange, 9 brun, 10 rose, 11 gris foncé, 12 gris, 13 vert clair, 14 bleu clair, 15 gris clair). 16-31 : 16 gris. 32-247 : cube de couleurs 6 × 6 × 6 (couleur = 32 + 36 × R + 6 × V + B, chaque composante de 0 à 5). 248-255 : 8 gris.

## KERNAL

Table de sauts aux mêmes adresses que sur les Commodore : OPEN `$FFC0`, CLOSE `$FFC3`, CHKIN `$FFC6`, CHKOUT `$FFC9`, CLRCHN `$FFCC`, CHRIN `$FFCF`, CHROUT `$FFD2`, LOAD `$FFD5`, SAVE `$FFD8`, VERIFY `$FFDB`, SYS `$FFDE`, STOP `$FFE1`, GETIN `$FFE4`, CLALL `$FFE7`. En assembleur, `JSR $FFD2` affiche le caractère contenu dans A, comme sur le C64.

Routines graphiques, dans une seconde table : `$FFA0` GPLOT (pixel), `$FFA3` GLINE (segment), `$FFA6` GBOX (rectangle), `$FFA9` GCERCLE (cercle), `$FFAC` GLIRE (couleur d'un pixel dans A). Elles lisent leurs paramètres en page 3 : GX `$0310`, GY `$0312`, GCOUL `$0314`, GPLEIN `$0315`, GX1 `$0316`, GY1 `$0318`, GX2 `$031A`, GY2 `$031C`, GCX `$0328`, GCY `$032A`, GR `$032C` (entiers signés de 16 bits, octet bas d'abord). Le compteur d'images est en `$0301`. Les durées des notes (8 × 2 octets) sont en `$0360` : l'interruption de l'image les décompte et relâche la note quand elles arrivent à zéro.

Le KERNAL est écrit en assembleur 65C02 (`src/kernal.s`). Le travail lourd (dessin des caractères, défilement, éditeur de ligne) est confié au circuit console de la machine, comme dans un terminal. OPEN, CLOSE, CHKIN, CHKOUT, CLRCHN et CLALL gèrent les fichiers de données (table de 10 fichiers en page 3) ; CHRIN, CHROUT et GETIN lisent ou écrivent le fichier choisi par CHKIN ou CHKOUT, comme sur le C64. Le BRK affiche son adresse et revient au BASIC.

## Le BASIC

### D'où il vient

`origine/m6502.asm` est le source publié par Microsoft (github.com/microsoft/BASIC-M6502, licence MIT), écrit pour l'assembleur MACRO-10 des PDP-10. `outils/macro10.py` l'assemble dans sa configuration Commodore (`REALIO=3`) avec les messages d'erreur longs (`LNGERR=1`). Il en écrit en même temps une traduction en syntaxe 6502 moderne, `origine/basic_origine.s` : conditions résolues, macros développées, commentaires d'origine conservés. `node outils/verifier_conversion.js` vérifie que cette traduction redonne exactement les mêmes octets (0 différence sur 65 536).

### Ce que REBOOT 65 y change

`outils/patcher_basic.py` applique les modifications suivantes, toutes signalées par « REBOOT 65 » dans `src/basic.s` :

1. RND(0) lit le compteur et le hasard du circuit système (`$FE04`) au lieu des minuteries du PET.
2. Les mots-clés et les noms de variables peuvent être tapés en minuscules (sous-programme `UPCASE` appelé par `CRUNCH`).
3. PEEK peut lire la ROM du BASIC : la variante Commodore renvoyait 0 pour la cacher.
4. Le message de démarrage, aligné à gauche, et le nombre d'octets libres écrit sans espace devant (routine `LINPRG`).
5. Une seconde table de mots-clés : la table d'origine est pleine (256 octets), donc `CRUNCH` et `LIST` continuent dans `XRESLST` (`src/graphisme.s`).
6. Les instructions ajoutées (graphisme et son) sont aiguillées depuis `NEWSTT` (étiquette `SNERRX`) vers `XSTMT`.
7. Les fonctions POINT et MOUSE sont aiguillées depuis `ISFUN` vers `XFONC`.
8. `WAIT VBL` est reconnu au début de `FNWAIT`.
9. `LIST` écrit tel quel le texte qui suit `REM` (routines `XLSTOK` et `XLINPRT`) : les lettres accentuées, codées à partir de $80, n'y sont plus prises pour des mots-clés, comme le faisait le BASIC d'origine.

### Comportements hérités de 1978 (normaux)

- LIST commence par une ligne vide, comme sur le PET.
- Une ligne tapée fait au plus 80 caractères. Si elle en fait exactement 80, le curseur passe à la ligne suivante et RETURN n'envoie rien (comme sur le C64) : remontez d'une ligne avant RETURN.
- Hors guillemets et hors `REM`, les caractères accentués sont ignorés dans une ligne de programme ; entre guillemets et après `REM`, ils sont gardés (et `LIST` les réécrit).
- Le code 255 est π (comme sur les Commodore) : `ÿ` s'affiche donc π.
- `DEF FN` n'est pas permis en mode direct.
- L'œuf de Pâques de Microsoft est toujours là : `WAIT 6502,1` écrit « MICROSOFT! » en mémoire à partir de `$8000` (dans la banque étendue visible).

## Manuel d'assembleur

`doc/assembleur/` contient un manuel pédagogique de la programmation en assembleur 65C02 sur le REBOOT 65 (48 pages) : `programmer-en-assembleur.pdf` et `programmer-en-assembleur.odt`. Il part de zéro (binaire, hexadécimal, mémoire), fait écrire un premier programme dans le moniteur puis dans l'assembleur de la page, enseigne le jeu d'instructions, puis utilise la machine : texte, clavier, routines graphiques, mémoire vidéo, circuit de copie, palette, son, mémoire étendue, mélange BASIC et assembleur, et un projet complet (un champ d'étoiles). Annexes : instructions du 65C02, registres, KERNAL, couleurs, codes des caractères, solutions des exercices. La page de la machine et `manuel.html` y renvoient par un lien vers `doc/assembleur/programmer-en-assembleur.pdf` : en ligne, il faut donc publier ce fichier au même chemin, à côté de `index.html`.

| Fichier | Rôle |
|---|---|
| `manuel_assembleur.md` | le texte du manuel (Markdown) ; `{{fichier.s}}` y insère un exemple, `{{VERSION}}` la version de la machine |
| `exemples/*.s` | les 16 programmes du manuel, à ouvrir dans l'assembleur de la page |
| `images/*.png` | les captures d'écran |
| `verifier_exemples.js` | assemble et exécute chaque exemple et vérifie ce qu'il écrit à l'écran ; `--images` refait les captures de l'écran de la machine |
| `captures_page.py` | refait les trois captures de la page (moniteur, assembleur) avec Playwright |
| `construire_manuel.py` | construit l'ODT (pandoc, puis les styles : polices DejaVu et Fira Sans, page A4, titres, blocs de code, tableaux) et le PDF (LibreOffice, qui met aussi à jour le sommaire) |

Pour refaire le manuel (il faut Node.js, Python 3, pandoc 3 et LibreOffice) :

```
node doc/assembleur/verifier_exemples.js --images
python3 doc/assembleur/captures_page.py        (facultatif, il faut Playwright)
python3 doc/assembleur/construire_manuel.py
```

`node outils/tests.js` vérifie aussi les exemples du manuel : si une modification de la machine en casse un, les tests le signalent.

## Reconstruire

Il faut Node.js (version 18 ou plus) :

```
node outils/construire.js      assemble la ROM (rom/) et écrit index.html
node outils/tests.js           lance les 163 vérifications automatiques
python3 outils/tester_page.py  vérifie la page dans un navigateur (26 vérifications ; il faut Playwright)
node outils/illustrations.js   refait les images du manuel (doc/images)
```

Pour refaire la conversion du BASIC depuis le source Microsoft (Python 3 nécessaire) :

```
node outils/verifier_conversion.js
python3 outils/patcher_basic.py build/basic_origine.s src/basic.s
```

`outils/asm65.js` est l'assembleur 65C02 du projet. C'est lui que la page utilise ; il fonctionne aussi en ligne de commande :

```
node outils/asm65.js -o sortie.bin --plage C000-FFFF --sym sortie.sym fichier1.s fichier2.s
```

## Contenu de l'archive

```
index.html                  la machine, prête à ouvrir
manuel.html, doc/images/    le manuel (produit depuis doc/manuel.md)
VERSION                     numéro de version
README.md                   ce fichier
LICENCE.txt                 licence MIT de REBOOT 65
src/basic.s                 BASIC de REBOOT 65 (source modifiable)
src/kernal.s                KERNAL
src/graphisme.s             instructions graphiques et routines de dessin
src/son.s                   instructions sonores
src/moniteur.js             moniteur, désassembleur, chargement de l'assembleur
src/images.js               conversion des images en 256 couleurs
doc/manuel.md               texte du manuel
doc/studio/                 REBOOT 65 Creative Studio : audit et documents de conception
doc/assembleur/             manuel d'assembleur : PDF (lié depuis la page), ODT, texte, exemples .s,
                            images, outils de vérification et de construction
src/cpu65c02.js             processeur
src/machine.js              mémoire, circuits, console, clavier, fichiers
src/police.js               police 8×10 ISO-8859-15
src/index.html              modèle de la page (index.html)
src/bus.js                  bus d'événements commun à la page et au studio
src/ui/                     la page, en modules (voir « Organisation de la page »)
exemples/                   cycle, police, primitives, sprites, transitions, dessin,
                            musique, sons (.bas)
origine/m6502.asm           source d'origine de Microsoft (inchangé)
origine/LICENSE-Microsoft.txt
origine/basic_origine.s     traduction exacte, avant modifications
outils/                     macro10.py, patcher_basic.py, asm65.js, construire.js,
                            tests.js, tester.js, tester_page.py, verifier_conversion.js, png.js,
                            manuel.js, illustrations.js
rom/rom.bin, rom/rom.sym    ROM de 16 Ko ($C000-$FFFF) et table des symboles
```

## Licences

REBOOT 65 (KERNAL, graphisme, son, machine, police, outils) : © 2026 ENTROPIE, licence MIT, voir `LICENCE.txt`.
BASIC : Microsoft BASIC for 6502 v1.1, © Microsoft Corporation, licence MIT, voir `origine/LICENSE-Microsoft.txt`.
