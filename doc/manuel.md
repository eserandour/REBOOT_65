# REBOOT 65 — manuel

REBOOT 65 est un ordinateur 8 bits qui n'a jamais existé, et qui fonctionne dans un navigateur. Il est entièrement libre : le processeur, la mémoire, l'écran, le son et le système ont été écrits pour lui, et son BASIC est celui que Microsoft a écrit en 1978 pour le 6502, publié sous licence libre MIT en 2025. C'est ce BASIC qui animait le Commodore PET, puis, à peu de choses près, le Commodore 64.

La machine est pensée pour la création : images en 256 couleurs, animation sans scintillement, son à huit voix, et publication d'une œuvre sous la forme d'une simple page web.

![L'écran au démarrage](doc/images/demarrage.png)

## La machine en bref

| | |
|---|---|
| Processeur | 65C02 à 8 MHz (huit fois un Commodore 64) |
| Mémoire | 32 Ko pour le BASIC (31 743 octets libres), 2 Mo de mémoire étendue en 256 banques |
| Écran | 320 × 200 pixels carrés (format 16/10, comme un écran plat), 256 couleurs choisies parmi 16,7 millions, quatre pages |
| Texte | 40 colonnes × 20 lignes, caractères de 8 × 10 pixels, accents français |
| Son | 8 voix (triangle, dent de scie, impulsion, bruit) avec enveloppe, et un canal d'échantillons |
| BASIC | Microsoft BASIC 6502 1.1 (1978), avec 26 instructions et deux fonctions ajoutées |

## Premiers pas

Ouvrez la page de REBOOT 65, cliquez sur l'écran bleu, et tapez :

```
PRINT "BONJOUR"
```

puis la touche Entrée. La machine répond BONJOUR, puis READY. : elle attend la commande suivante.

Les mots du BASIC peuvent être tapés en minuscules : `print`, `goto`, `for` sont reconnus. Ce qui est entre guillemets reste tel quel, accents compris.

La police dessine tous les caractères du jeu ISO-8859-15 (codes 32 à 126 et 160 à 255), en 8 × 10 pixels : les lettres accentuées, majuscules comprises, `€`, `œ`, `Œ`, `æ`, `ç`… Les majuscules accentuées ont exactement la hauteur des autres majuscules : l'accent se pose au-dessus, dans les deux rangées de pixels du haut. L'exemple `police` les montre toutes, comme la scène 5 du moteur DOS : les tables de caractères, l'écriture en inverse, les majuscules accentuées en taille 2 entre deux lignes qui passent par le haut et le bas des lettres, des mots en tailles 3 et 4 écrits par `TEXT`, et du texte sans fond sur un dégradé.

![La police : majuscules accentuées](doc/images/police.png)

Une ligne qui commence par un numéro n'est pas exécutée : elle est rangée dans le programme. `LIST` affiche le programme, `RUN` le lance, `NEW` l'efface.

```
10 PRINT "Bonjour, ÉLÈVE !"
20 GOTO 10
RUN
```

Le programme tourne sans fin : la touche **Échap** l'arrête (c'est la touche STOP de la machine).

![Un premier programme](doc/images/bonjour.png)

### Le clavier

| Touche du PC | Effet |
|---|---|
| Entrée | RETURN : envoie la ligne |
| Retour arrière | efface le caractère à gauche |
| Suppr | efface le caractère sous le curseur |
| Inser | ouvre une case pour insérer |
| Flèches | déplacent le curseur dans tout l'écran |
| ↖ (Début) | ramène le curseur en haut ; avec Maj : efface l'écran |
| Échap | STOP : interrompt le programme |

Comme sur le C64, **l'écran est l'éditeur** : pour corriger une ligne du programme, faites `LIST`, remontez avec les flèches sur la ligne, corrigez-la, puis Entrée. Une ligne peut occuper deux lignes d'écran (80 caractères au plus).

### Les boutons sous l'écran

Ils sont rangés en deux rangées :

- **en haut, le programme et les outils** : Exemples, Coller un programme, Enregistrer en .bas, puis à droite Moniteur, Assembleur et Fichiers ;
- **en bas, garder et montrer** : Sauver l'état, Reprendre un état, Enregistrer une vidéo, Publier, puis à droite Son et Réinitialiser, qui agissent sur toute la machine.

### Coller un programme

Le bouton **Coller un programme** ouvre une fenêtre où l'on colle (ou tape) un programme entier, ou bien où l'on ouvre un fichier `.bas`. Ses lignes sont tapées une à une, comme au clavier. On peut aussi faire Ctrl+V directement sur l'écran. Le menu **Exemples** tape et lance des programmes tout faits.

### Garder ses programmes

`SAVE "NOM"` enregistre le programme dans le navigateur, `LOAD "NOM"` le recharge, `VERIFY "NOM"` vérifie qu'il est identique. Le bouton **Fichiers** les liste ; chacun peut être téléchargé en `.prg` (le format du C64) et un `.prg` déposé sur la page se charge directement, y compris un programme BASIC du C64.

Les images converties, les sons et les fichiers chargés en mémoire étendue apparaissent aussi dans **Fichiers**, sous « En mémoire étendue ». Ils restent dans le navigateur : après avoir rechargé la page, le bouton **SHOW n** d'une image (ou **Écouter** d'un son) la remet en mémoire et l'affiche. On peut aussi les télécharger en `.png` ou en `.wav`.

Pour garder un programme sur votre ordinateur, le plus simple est le bouton **Enregistrer en .bas** : il enregistre le programme en mémoire dans un fichier texte (par exemple `jeu.bas`), lisible et modifiable dans n'importe quel éditeur. Pour le reprendre, déposez ce fichier sur la page, ou ouvrez-le dans **Coller un programme**. Le panneau **Fichiers** propose aussi **Télécharger .bas** pour chaque programme rangé par `SAVE`.

### Sauver l'état, enregistrer une vidéo

**Sauver l'état** fige toute la machine dans un fichier `.r65` : le programme, ses variables, l'écran, les images, le son, même un programme en train de tourner. **Reprendre un état** (ou ce fichier déposé sur la page) la remet exactement au même point, et le programme continue comme s'il ne s'était pas arrêté. C'est utile pour reprendre un travail le lendemain, ou pour garder un moment précis d'une œuvre générative.

**Enregistrer une vidéo** filme l'écran et le son ; le même bouton arrête et télécharge la vidéo (MP4, ou WebM selon le navigateur). Elle fait 1280 × 800 : chaque pixel de la machine y devient un carré net de 4 × 4. Le son est filmé tel qu'on l'entend : s'il est coupé, la vidéo est muette.

## Le BASIC

Le BASIC de REBOOT 65 est celui du PET et du C64. Tous les livres et listings de l'époque s'appliquent, sauf ce qui touche directement aux circuits du C64 (les `POKE 53280`, les sprites, le SID).

Quelques rappels :

| | |
|---|---|
| Variables | `A`, `NOM$` (chaîne), `N%` (entier) ; seules les deux premières lettres comptent |
| Tableaux | `DIM T(100)`, `DIM M$(10,10)` |
| Calcul | `+ - * / ^`, `INT`, `ABS`, `SQR`, `SIN`, `COS`, `TAN`, `ATN`, `LOG`, `EXP`, `RND`, `SGN` |
| Chaînes | `LEN`, `LEFT$`, `RIGHT$`, `MID$`, `CHR$`, `ASC`, `STR$`, `VAL` |
| Contrôle | `IF ... THEN`, `FOR ... TO ... STEP`, `NEXT`, `GOTO`, `GOSUB`, `RETURN`, `ON ... GOTO`, `END`, `STOP`, `CONT` |
| Entrées | `INPUT`, `GET` (une touche, sans attendre), `DATA`, `READ`, `RESTORE` |
| Mémoire | `PEEK`, `POKE`, `SYS`, `WAIT`, `FRE` |
| Temps | `TI` (soixantièmes de seconde), `TI$` (heure sous la forme HHMMSS) |

`PRINT CHR$(147)` efface l'écran ; les codes de couleur du C64 fonctionnent aussi (`CHR$(5)` blanc, `CHR$(28)` rouge, `CHR$(158)` jaune…).

Les messages d'erreur sont en anglais, comme sur le C64 : `?SYNTAX ERROR`, `?ILLEGAL QUANTITY ERROR`…

## Dessiner

L'écran est une image de 320 × 200 pixels ; le point (0,0) est en haut à gauche, le point (319,199) en bas à droite. Chaque pixel prend une couleur de 0 à 255.

Les pixels sont carrés et l'image est en 16/10, comme sur un écran plat d'aujourd'hui : un carré de 60 × 60 pixels est carré et `CIRCLE` trace des cercles ronds.

| Instruction | Effet |
|---|---|
| `CLS` ou `CLS fond` | efface l'écran (avec la couleur `fond`) |
| `PSET x,y,c` | allume un pixel |
| `LINE x1,y1,x2,y2,c` | trace un segment |
| `BOX x1,y1,x2,y2,c` | trace un rectangle ; `BOX x1,y1,x2,y2,c,1` le remplit |
| `CIRCLE x,y,r,c` | trace un cercle ; `CIRCLE x,y,r,c,1` trace un disque plein |
| `POINT(x,y)` | donne la couleur d'un pixel (fonction) |
| `COLOR encre,fond` | couleurs du texte |
| `LOCATE colonne,rangée` | place le curseur de texte |

Ce qui sort de l'écran n'est simplement pas dessiné : on peut tracer un cercle à moitié hors du cadre.

```
10 CLS 0
20 FOR I=0 TO 35
30 A=I*3.14159/18
40 CIRCLE 160+45*COS(A),100+45*SIN(A),45,32+I*6
50 NEXT
```

![36 cercles](doc/images/rosace.png)

### Les couleurs

Au démarrage, les couleurs 0 à 15 sont celles du C64 (0 noir, 1 blanc, 2 rouge, 3 cyan, 4 violet, 5 vert, 6 bleu, 7 jaune, 8 orange, 9 brun, 10 rose, 11 à 15 gris et teintes claires), 16 à 31 sont des gris, et 32 à 247 un cube de couleurs : couleur = 32 + 36 × rouge + 6 × vert + bleu, chaque composante allant de 0 à 5.

`PALETTE n,r,v,b` change la couleur n (rouge, vert, bleu de 0 à 255). Le changement est immédiat sur tout l'écran, sans redessiner : c'est le moyen le plus rapide d'animer.

```
10 CLS 0
20 FOR Y=0 TO 199:LINE 0,Y,319,Y,100+(Y AND 31):NEXT
30 FOR C=0 TO 31:V=128+127*SIN((C+T)/5)
40 PALETTE 100+C,V,V/2,255-V:NEXT
50 WAIT VBL:T=T+1:GOTO 30
```

![Une palette qui ondule](doc/images/palette.png)

### Faire tourner les couleurs : ROTATE

`ROTATE premier,dernier` fait tourner d'un cran les couleurs `premier` à `dernier` de la palette : chaque couleur prend la place de sa voisine, et la dernière revient au début. C'est le **cycle de palette** des démos du PC et de l'Amiga : l'image ne bouge pas, seules les couleurs se déplacent, et pourtant tout semble couler. Un troisième nombre donne le sens et la vitesse : `ROTATE 32,255,-1` tourne dans l'autre sens, `ROTATE 32,255,4` avance de quatre crans d'un coup. Le circuit de copie fait le travail en une fraction de milliseconde : on peut en mettre plusieurs à chaque image.

```
10 CLS 0
20 FOR I=0 TO 255:X=65+(I AND 15)*12:Y=5+INT(I/16)*12
30 BOX X,Y,X+9,Y+9,I,1:NEXT
40 WAIT VBL:ROTATE 0,255:GOTO 40
```

![Les 256 couleurs qui tournent](doc/images/cycle.png)

Les cases sont des carrés de 10 pixels, séparés de 2 pixels, comme dans la scène 4 du moteur DOS.

### Fondu de palette : FADE

`FADE adresse,t` passe en douceur d'une palette à une autre. Les deux palettes sont rangées en mémoire étendue, l'une derrière l'autre : la palette A à `adresse`, la palette B à `adresse` + 768 (trois octets par couleur : rouge, vert, bleu). `FADE adresse,0` donne la palette A, `FADE adresse,255` la palette B, et entre les deux un mélange : il suffit de faire monter `t` d'image en image. On garde la palette du moment en la lisant avec `PEEK(65079)` (après `POKE 65078,0`, chaque lecture donne la composante suivante) :

```
10 BANK 0:POKE 65078,0
20 FOR I=0 TO 767:POKE 32768+I,PEEK(65079):NEXT
30 FOR I=0 TO 767:POKE 33536+I,0:NEXT
40 FOR T=0 TO 255 STEP 5:WAIT VBL:FADE 0,T:NEXT
```

Ce programme garde la palette actuelle en A, met une palette toute noire en B, et fond l'écran au noir en une seconde. L'exemple `cycle` reprend ainsi la scène 4 du moteur DOS : cycle à droite, cycle à gauche, puis fondu vers une palette rouge.

L'exemple `primitives` du menu **Exemples** mêle tout cela en mouvement, en cinq tableaux : une spirale de lignes, un « qix » (une ligne qui rebondit en laissant une traîne qu'elle efface derrière elle), des polygones qui tournent en rétrécissant, un tunnel de disques pleins, des ronds dans l'eau avec des points qui scintillent. Chaque image n'ajoute que quelques traits ; `ROTATE` fait couler les couleurs et `FADE` fait les fondus entre les tableaux. C'est la bonne manière d'animer en BASIC : redessiner tout l'écran à chaque image serait trop lent pour un BASIC de 1978, même à 8 MHz.

Pour un mouvement régulier, chaque pas doit durer exactement le même nombre d'images. `WAIT VBL` seul ne suffit pas : un pas un peu trop long en rate une, et l'animation saute. L'exemple tient le rythme avec le compteur d'images, à l'adresse 769, qui augmente de 1 cinquante fois par seconde : il attend que `NI` images soient passées depuis le pas précédent (une pour la spirale, trois pour les polygones, plus longs à calculer), et il ne prend jamais de retard.

```
170 WV=(WV+NI) AND 255
172 DV=(PEEK(769)-WV) AND 255:IF DV>127 THEN WAIT VBL:GOTO 172
174 IF DV THEN WV=PEEK(769)
```

![Primitives : des polygones pleins qui tournent](doc/images/primitives.png)

### Animer sans scintillement

La machine a quatre pages d'écran (0 à 3). `PAGE vue,dessin` choisit celle que l'on voit et celle où l'on dessine. On dessine sur la page cachée, puis on la montre d'un coup, au début d'une image (`WAIT VBL` attend l'image suivante, cinquante fois par seconde) :

```
10 CLS 0:D=1
20 PAGE 1-D,D:BOX 0,0,319,199,0,1
30 CIRCLE 160,100,RND(1)*100,RND(1)*255
40 WAIT VBL:PAGE D:D=1-D:GOTO 20
```

`COPY source,destination` recopie une page entière en 8 millièmes de seconde : on peut dessiner un décor une seule fois sur une page libre, puis le recopier sur la page cachée à chaque image avant d'y tracer ce qui bouge.

### Des sprites : BLIT

`BLIT page,sx,sy,l,h,x,y` recopie un morceau rectangulaire d'une page (l pixels de large, h de haut, coin en sx,sy) à l'endroit x,y de la page de dessin. On dessine ses personnages une seule fois sur une page cachée, la page 3 par exemple : c'est la « feuille de sprites ». Un huitième nombre donne une couleur **transparente**, qui n'est pas recopiée : le personnage se découpe sur le décor. Un neuvième le **retourne** : 1 en miroir horizontal, 2 à l'envers, 3 les deux. Ce qui sort de l'écran est simplement coupé.

```
10 PAGE 0,3:CLS 0:CIRCLE 16,16,14,7,1:CIRCLE 11,11,4,1,1
20 PAGE 0,0:CLS 6
30 FOR I=0 TO 9:BLIT 3,0,0,32,32,I*30,RND(1)*160,0:NEXT
```

Le premier programme dessine une balle jaune sur fond noir (couleur 0) en page 3, puis en pose dix copies sur l'écran bleu, sans le carré noir autour. L'exemple `sprites` du menu fait nager des poissons : le décor est recopié par `COPY` à chaque image, puis chaque poisson est posé par `BLIT`, retourné quand il change de sens.

![Sprites : l'aquarium](doc/images/sprites.png)

### Des polygones pleins : AREA et AREAFILL

`AREA x,y` ajoute un sommet au polygone en cours ; `AREAFILL c` le remplit de la couleur c, puis oublie ses sommets. `AREAFILL c,1` trace seulement son contour. On peut ajouter les sommets dans une boucle :

```
10 CLS 0
20 FOR I=0 TO 4:A=I*2.513:AREA 160+80*COS(A),100+80*SIN(A):NEXT
30 AREAFILL 5
```

Ce programme remplit une étoile à cinq branches : avec AREAFILL, un point est coloré quand on croise un nombre impair de côtés pour l'atteindre depuis l'extérieur, d'où le pentagone vide au centre. Deux polygones qui ont un côté commun se touchent sans laisser de trou.

### Du texte au pixel près : TEXT

`TEXT x,y,chaîne,c` écrit une chaîne à n'importe quel endroit, au pixel près, sans fond et sans bouger le curseur. Un cinquième nombre l'agrandit (de 1 à 8 fois), un sixième lui donne un fond. Une chaîne de n caractères fait 8 × n pixels de large à la taille 1 : `TEXT 160-LEN(T$)*4,Y,T$,C` la centre exactement, quelle que soit sa longueur.

```
10 CLS 0:T$="Été":TEXT 160-LEN(T$)*16,60,T$,7,4
```

Les majuscules accentuées gardent, agrandies, la hauteur des autres majuscules : l'accent se pose au-dessus.

### Dégradé de palette : RAMP

`RAMP a,b,r1,v1,b1,r2,v2,b2` fait passer régulièrement les couleurs a à b de la teinte (r1,v1,b1) à la teinte (r2,v2,b2). Un ciel en une ligne :

```
10 CLS 0:RAMP 64,163,0,0,40,255,140,60
20 FOR Y=0 TO 199:LINE 0,Y,319,Y,64+Y/2:NEXT
```

Avec `ROTATE`, les couleurs d'un dégradé se mettent à couler.

### Pot de peinture : PAINT

`PAINT x,y,c` remplit de la couleur c toute la zone qui entoure le point (x,y) et qui a la même couleur que lui, jusqu'aux bords d'une autre couleur : l'intérieur d'un cercle, d'une forme tracée à la main.

```
10 CLS 0:CIRCLE 160,100,60,7:LINE 100,100,220,100,7
20 PAINT 160,80,2:PAINT 160,120,5
```

### Transitions : WIPE

`WIPE page,effet,durée` montre peu à peu une autre page à la place de celle qu'on voit, en `durée` images (50 par seconde). Le programme continue pendant la transition : il peut préparer l'écran suivant ou jouer de la musique. Les effets : 0 fondu par pixels, 1 volet vers la droite, 2 volet vers le bas, 3 iris (un cercle qui grandit), 4 rideau qui s'ouvre du centre.

```
10 PAGE 0,1:CLS 2:TEXT 104,90,"BONJOUR",7,2
20 PAGE 0,0:CLS 6
30 WIPE 1,3,100
40 IF PEEK(65261) THEN 40
50 GOTO 50
```

![L'iris : un vitrail rempli par PAINT apparaît dans un paysage](doc/images/transitions.png)

L'exemple `transitions` montre les cinq effets. La ligne 40 attend la fin de la transition (le registre vaut 1 tant qu'elle dure). En mode direct, BASIC remontre sa page dès qu'il attend une ligne : `WIPE` sert dans les programmes.

### La souris : MOUSE

`MOUSE(0)` et `MOUSE(1)` donnent la position de la souris (ou du doigt) au-dessus de l'écran, en pixels de la machine (0-319, 0-199) ; `MOUSE(2)` les boutons : 1 le bouton gauche ou le doigt posé, 2 le droit, 4 celui du milieu. Un programme de dessin :

```
10 CLS 0
20 IF MOUSE(2)=1 THEN CIRCLE MOUSE(0),MOUSE(1),3,7,1
30 IF MOUSE(2)=2 THEN CLS 0
40 GOTO 20
```

## Images

Déposez une photo (PNG, JPG…) sur la page : une fenêtre la convertit en 320 × 200 pixels et 256 couleurs, en gardant ses proportions à l'écran, et la range dans l'un des 32 emplacements (0 à 31) de la mémoire étendue. Elle s'affiche ensuite par :

```
SHOW 0
```

On choisit de remplir l'écran (l'image est recadrée) ou de la garder entière (bandes noires), avec ou sans tramage (dégradés plus doux, grain visible). Les 16 premières couleurs restent celles de la machine, pour que le texte et le dessin gardent leurs couleurs : `COLOR 1` reste blanc sur une photo.

`SHOW n,page` affiche l'image sur une autre page ; `SHOW n,page,0` garde la palette actuelle.

### Écrire sur une image

`COLOR encre,fond,1` écrit le texte **sans fond** : seuls les traits des lettres sont posés, l'image reste visible autour. `COLOR encre,fond,0` revient au texte habituel.

```
10 SHOW 0:COLOR 1,0,1
20 LOCATE 2,17:PRINT "Un texte posé sur l'image"
30 GOTO 30
```

![Du texte posé sur une image](doc/images/image.png)

## Son

Le son démarre au premier clic ou à la première touche (les navigateurs l'exigent). Le bouton **Son** le coupe.

| Instruction | Effet |
|---|---|
| `SOUND voix,fréquence` | joue une note sur la voix 0 à 7 (fréquence en hertz) ; `SOUND voix,0` la relâche |
| `SOUND voix,fréquence,durée` | la note est relâchée après `durée` images (1/50 s), pendant que le programme continue |
| `ENVELOPE voix,a,d,s,r` | attaque, déclin, maintien, relâchement (0-15, comme le SID du C64) |
| `WAVE voix,forme,largeur` | 0 triangle, 1 dent de scie, 2 impulsion (largeur 128 = carré), 3 bruit |
| `VOLUME voix,volume,panoramique` | volume 0-255 ; panoramique 0 à gauche, 128 au centre, 255 à droite |

```
10 ENVELOPE 0,1,6,8,7:WAVE 0,2,100
20 FOR I=0 TO 12:SOUND 0,262*2^(I/12),10
30 FOR T=1 TO 12:WAIT VBL:NEXT:NEXT
```

### Échantillons

Déposez un son (WAV, MP3, OGG) sur la page : il est converti (mono, 8 bits) et rangé en mémoire étendue, et la fenêtre donne la commande pour l'écouter, par exemple :

```
SAMPLE 0,22050,11025
```

`SAMPLE début,longueur,fréquence,1` le joue en boucle, `SAMPLE 0,0,0` l'arrête. 2 Mo contiennent environ trois minutes à 11 025 Hz.

## Fichiers de données

Un programme peut écrire et relire ses propres fichiers (textes, scores, données), gardés dans le navigateur :

```
10 OPEN 2,8,2,"NOTES,W"
20 PRINT#2,"PREMIÈRE LIGNE"
30 PRINT#2,"DEUXIÈME LIGNE"
40 CLOSE 2
50 OPEN 1,8,2,"NOTES"
60 INPUT#1,A$:PRINT A$
70 IF ST=0 THEN 60
80 CLOSE 1
```

`OPEN numéro,8,2,"NOM,W"` ouvre en écriture, `"NOM,A"` ajoute à la fin, `"NOM"` seul ouvre en lecture. `PRINT#`, `INPUT#`, `GET#` et `CMD` utilisent ensuite ce numéro, et `CLOSE numéro` termine. La variable `ST` vaut 64 quand la fin du fichier est atteinte. Le périphérique 3 est l'écran, comme sur le C64.

## Assembleur

Pour aller plus vite que le BASIC, on programme le 65C02 directement. Le manuel [Programmer en assembleur](doc/assembleur/programmer-en-assembleur.pdf) (PDF, 48 pages) l'enseigne pas à pas, en partant de zéro ; cette section n'en donne que l'essentiel.

Le bouton **Assembleur** ouvre un éditeur de source, avec un exemple. « Assembler et charger » place le code en mémoire et indique comment le lancer. La syntaxe est classique : étiquettes, `LDA #$41`, `.byte`, `.word`, `.text "…"`.

```
CHROUT  = $FFD2         ; écrit le caractère de A, comme sur le C64
        * = $8000
        LDX #0
BOUCLE: LDA MESSAGE,X
        BEQ FIN
        JSR CHROUT
        INX
        BNE BOUCLE
FIN:    RTS
MESSAGE: .text "BONJOUR !"
        .byte 13, 0
```

Le code va de préférence dans une banque de mémoire étendue que le BASIC n'utilise pas : ici la banque 255, visible en `$8000` après `BANK 255`. On le lance par `BANK 255:SYS 32768`.

Le bouton **Moniteur** ouvre une ligne de commande pour regarder la mémoire (`m c000`), désassembler (`d e300`), assembler une instruction (`a 0380 lda #$41`) ou écrire des octets.

Les routines du système sont aux mêmes adresses que sur le C64 : `$FFD2` écrit un caractère, `$FFCF` lit une ligne, `$FFE4` lit une touche. Les routines graphiques sont en `$FFA0` (pixel), `$FFA3` (segment), `$FFA6` (rectangle), `$FFA9` (cercle), `$FFAC` (lecture d'un pixel). Le fichier README.md du projet donne la carte de la mémoire et tous les registres.

## Publier une œuvre

Le bouton **Publier…** crée une page web autonome contenant la machine et le programme en mémoire, avec les images et les sons de la mémoire étendue. On choisit son titre ; avec « écran seul », l'image occupe toute la fenêtre, sans boutons. La page affiche « Cliquez pour commencer », puis lance le programme. Les outils de création (exemples, moniteur, assembleur, fichiers, publication) n'y sont pas : la page publiée est un lecteur, plus léger ; sans « écran seul », elle garde le son, l'état, la vidéo et la réinitialisation.

Il suffit de déposer ce fichier sur un site : il ne dépend d'aucun autre fichier, ni d'aucune connexion.

## Mémento des instructions ajoutées

Les instructions sont rangées par usage. Les crochets entourent ce qui est facultatif.

### Dessin

| Instruction | |
|---|---|
| `CLS [fond]` | efface la page de dessin |
| `PSET x,y,c` | pixel |
| `LINE x1,y1,x2,y2,c` | segment |
| `BOX x1,y1,x2,y2,c[,1]` | rectangle, plein avec `,1` |
| `CIRCLE x,y,r,c[,1]` | cercle (rond à l'écran) ; avec `,1`, disque plein |
| `AREA x,y` | ajoute un sommet de polygone |
| `AREAFILL c[,1]` | remplit le polygone (ou son contour) |
| `PAINT x,y,c` | remplit une zone (pot de peinture) |
| `BLIT p,sx,sy,l,h,x,y[,c[,m]]` | copie un rectangle (sprites), couleur c transparente, m miroir |

### Texte

| Instruction | |
|---|---|
| `COLOR encre[,fond[,sans fond]]` | couleurs du texte |
| `LOCATE colonne,rangée` | position du curseur |
| `TEXT x,y,t$,c[,taille[,fond]]` | écrit au pixel près, agrandi |

### Couleurs

| Instruction | |
|---|---|
| `PALETTE n,r,v,b` | change une couleur |
| `RAMP a,b,r1,v1,b1,r2,v2,b2` | dégradé de palette |
| `ROTATE a,b[,pas]` | fait tourner les couleurs a à b (cycle de palette) |
| `FADE adresse,t` | fondu entre deux palettes de la mémoire étendue |

### Pages et images

| Instruction | |
|---|---|
| `PAGE vue[,dessin]` | pages affichée et dessinée (0-3) |
| `COPY source,destination` | copie une page |
| `WIPE page,effet,durée` | transition vers une autre page (effets 0 à 4) |
| `SHOW n[,page[,palette]]` | affiche une image rangée en mémoire étendue |
| `WAIT VBL` | attend l'image suivante |

### Mémoire étendue

| Instruction | |
|---|---|
| `BANK n` | banque de mémoire étendue visible en `$8000` |

### Son

| Instruction | |
|---|---|
| `SOUND voix,fréquence[,durée]` | note |
| `ENVELOPE voix,a,d,s,r` | enveloppe |
| `WAVE voix,forme[,largeur]` | forme d'onde |
| `VOLUME voix,volume[,panoramique]` | volume et position |
| `SAMPLE début,longueur,fréquence[,boucle]` | échantillon |

### Fonctions

| Fonction | |
|---|---|
| `POINT(x,y)` | couleur d'un pixel (-1 hors de l'écran) |
| `MOUSE(n)` | souris : 0 x, 1 y, 2 boutons |

## Licences

REBOOT 65 : © 2026 ENTROPIE, licence MIT. BASIC : Microsoft BASIC for 6502 version 1.1, © Microsoft Corporation, licence MIT.
