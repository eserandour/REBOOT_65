---
title: Programmer en assembleur sur le REBOOT 65
subtitle: Manuel pédagogique du processeur 65C02
author: ENTROPIE
date: Décembre 2026 — pour la machine version {{VERSION}}
lang: fr-FR
---

# Avant de commencer {-}

## À qui s'adresse ce manuel

Ce manuel s'adresse à celles et ceux qui savent déjà un peu programmer en BASIC sur le REBOOT 65, ou sur un autre ordinateur 8 bits, et qui veulent aller plus loin : parler directement au processeur. Aucune connaissance de l'assembleur n'est supposée. Chaque notion est introduite par un exemple qui marche, puis expliquée ligne par ligne.

Tous les programmes de ce manuel ont été assemblés et exécutés sur le REBOOT 65 avant d'être imprimés ici : vous pouvez les recopier tels quels.

## Ce qu'il faut

Il suffit de la page `index.html` du REBOOT 65, ouverte dans un navigateur récent. Deux outils de la page servent tout au long du manuel :

- le **Moniteur**, une ligne de commande qui montre la mémoire, désassemble et assemble une instruction à la fois ;
- l'**Assembleur**, un éditeur où l'on écrit un programme complet, avec des noms et des commentaires, et qui le place en mémoire d'un clic.

Ces deux outils font partie de la page, pas de la machine : ils ne prennent aucun octet de la mémoire du REBOOT 65.

## Comment lire ce manuel

Les chapitres 1 à 3 posent les bases : ce que fait un processeur, comment il compte, comment la mémoire est organisée. Les chapitres 4 et 5 font écrire un premier programme. Les chapitres 6 à 9 apprennent le langage lui-même. Les chapitres 10 à 14 utilisent tout ce que la machine sait faire : texte, clavier, dessin, couleurs, son, mémoire étendue. Le chapitre 15 réunit le tout dans un projet complet, et le chapitre 16 aide à trouver ses erreurs. Les annexes servent d'aide-mémoire.

Les nombres écrits avec un `$` devant sont en hexadécimal (base 16) : `$FF` vaut 255. Ceux qui commencent par `%` sont en binaire : `%101` vaut 5. Les autres sont en décimal. Le chapitre 2 explique tout cela.

# Ce que fait un processeur

## Une machine qui suit des ordres très simples

Un processeur ne comprend qu'une seule chose : une suite de nombres rangés en mémoire. Il lit un nombre, le reconnaît comme un ordre (une **instruction**), l'exécute, puis passe au suivant. Il recommence ainsi des millions de fois par seconde.

Les ordres sont minuscules : « prends le nombre 65 », « range-le à tel endroit », « ajoute 1 », « si le résultat vaut zéro, va plus loin ». Il n'existe pas d'instruction « affiche un cercle » ou « joue une note » : tout ce que fait un ordinateur est construit en enchaînant des milliers de petits ordres de ce genre. Le BASIC lui-même n'est qu'un grand programme de ce type, écrit en 1978 par Microsoft.

L'**assembleur** est la façon la plus directe d'écrire ces ordres. Au lieu d'écrire les nombres (`169 65`), on écrit des abréviations lisibles (`LDA #65`, « charge 65 dans l'accumulateur »), et un programme, lui aussi appelé assembleur, les traduit en nombres.

## Pourquoi programmer en assembleur

Un programme en assembleur est beaucoup plus rapide que le même programme en BASIC, souvent cent fois plus. Le BASIC doit relire et comprendre chaque ligne à chaque passage ; le processeur, lui, exécute directement les instructions. Sur le REBOOT 65, une boucle BASIC qui dessine des points en trace quelques centaines par seconde ; la même boucle en assembleur en trace plusieurs centaines de milliers.

L'assembleur donne aussi accès à tout : chaque circuit de la machine, chaque octet de mémoire, chaque cycle du processeur. C'est ainsi qu'étaient écrits les jeux et les démos des années 1980.

En contrepartie, il faut tout faire soi-même, et une erreur ne produit pas un message clair comme `?SYNTAX ERROR` : le programme fait simplement autre chose que prévu. D'où l'intérêt de commencer petit et d'avancer pas à pas, comme dans ce manuel.

## Le 65C02 du REBOOT 65

Le processeur du REBOOT 65 est un **65C02**, la version améliorée du célèbre **6502**. Le 6502, sorti en 1975, a équipé l'Apple II, le Commodore 64 (dans sa variante 6510), le BBC Micro, l'Atari 800, l'Oric et la console NES. Le 65C02, sorti au début des années 1980, ajoute quelques instructions bien pratiques (`STZ`, `BRA`, `PHX`, `PHY`…) et corrige quelques défauts.

Sur le REBOOT 65, il tourne à **8 MHz** : 8 millions de cycles par seconde, huit fois plus vite qu'un Commodore 64. Une instruction prend entre 2 et 7 cycles. L'écran se redessine 50 fois par seconde, ce qui laisse 160 000 cycles au programme entre deux images.

Tout ce que vous apprendrez ici vaut, à peu de chose près, pour tous les ordinateurs à 6502 : seules les adresses des circuits changent d'une machine à l'autre.

# Compter comme la machine

## Le bit et l'octet

La mémoire d'un ordinateur est faite de **bits**, des cases qui valent 0 ou 1. Le 65C02 les manipule par paquets de huit, les **octets**. Un octet peut prendre 2 × 2 × 2 × 2 × 2 × 2 × 2 × 2 = 256 valeurs, de 0 à 255.

On numérote les bits d'un octet de droite à gauche, du bit 0 (le plus faible) au bit 7 (le plus fort). Chaque bit vaut le double de son voisin de droite :

| Bit | 7 | 6 | 5 | 4 | 3 | 2 | 1 | 0 |
|---|---|---|---|---|---|---|---|---|
| Valeur | 128 | 64 | 32 | 16 | 8 | 4 | 2 | 1 |

L'octet `%01000001` vaut donc 64 + 1 = 65. C'est le code de la lettre « A ».

## Le binaire

Écrire un nombre en **binaire**, c'est écrire ses bits. En assembleur, on le fait précéder de `%` : `%01000001`. Pour convertir un nombre en binaire, on retire les valeurs des bits de la plus grande à la plus petite. Par exemple, pour 200 : 200 − 128 = 72 (bit 7 à 1), 72 − 64 = 8 (bit 6 à 1), 32 et 16 ne passent pas (bits 5 et 4 à 0), 8 − 8 = 0 (bit 3 à 1), le reste est à 0. Donc 200 = `%11001000`.

Le binaire est utile quand chaque bit a un sens à lui : par exemple, dans le registre de contrôle d'une voix sonore, le bit 7 ouvre la note et les bits 0 et 1 choisissent la forme d'onde.

## L'hexadécimal

Le binaire est long à écrire. On utilise donc la base 16, l'**hexadécimal**, avec seize chiffres : 0 à 9, puis A (10), B (11), C (12), D (13), E (14) et F (15). En assembleur, on le fait précéder de `$`.

L'astuce est qu'un chiffre hexadécimal correspond exactement à quatre bits :

| Hexa | Binaire | Décimal | Hexa | Binaire | Décimal |
|---|---|---|---|---|---|
| 0 | 0000 | 0 | 8 | 1000 | 8 |
| 1 | 0001 | 1 | 9 | 1001 | 9 |
| 2 | 0010 | 2 | A | 1010 | 10 |
| 3 | 0011 | 3 | B | 1011 | 11 |
| 4 | 0100 | 4 | C | 1100 | 12 |
| 5 | 0101 | 5 | D | 1101 | 13 |
| 6 | 0110 | 6 | E | 1110 | 14 |
| 7 | 0111 | 7 | F | 1111 | 15 |

Un octet s'écrit donc toujours avec deux chiffres hexadécimaux : `%01000001` = `0100 0001` = `$41`. Pour passer de l'hexadécimal au décimal, on multiplie le chiffre de gauche par 16 : `$41` = 4 × 16 + 1 = 65 ; `$FF` = 15 × 16 + 15 = 255.

## Les nombres de 16 bits

Avec un seul octet, on ne va pas plus loin que 255. Pour les adresses de la mémoire, le 65C02 utilise deux octets, soit 16 bits, de 0 à 65 535 (`$0000` à `$FFFF`). On parle de l'**octet haut** (les 8 bits de gauche) et de l'**octet bas** (les 8 bits de droite) : dans `$FFD2`, l'octet haut est `$FF` et l'octet bas `$D2`.

En mémoire, le 65C02 range toujours **l'octet bas d'abord**, puis l'octet haut. Le nombre `$1234` occupe deux cases : `$34`, puis `$12`. Cette convention revient partout ; on l'appelle le « petit-boutisme ».

L'assembleur sait extraire les deux moitiés d'un nombre : `<$1234` donne l'octet bas (`$34`) et `>$1234` l'octet haut (`$12`).

## Les nombres négatifs

Un octet peut aussi représenter un nombre de −128 à +127. Par convention, si le bit 7 est à 1, le nombre est négatif : `$FF` représente −1, `$FE` représente −2, `$80` représente −128. C'est le **complément à deux** : pour obtenir −n, on inverse tous les bits de n et on ajoute 1. Le processeur ne fait aucune différence entre les deux lectures ; c'est le programme qui décide si `$FF` veut dire 255 ou −1.

## Exercices

1. Convertissez en hexadécimal : 16, 100, 128, 255.
2. Convertissez en décimal : `$20`, `$7F`, `$C0`, `$0400`.
3. Comment l'adresse `$8000` est-elle rangée en mémoire, octet par octet ?

Les solutions sont en annexe F.

# La mémoire du REBOOT 65

## Une rue de 65 536 maisons

Le 65C02 voit 65 536 octets de mémoire, numérotés de `$0000` à `$FFFF`. Chaque numéro est une **adresse**. On peut imaginer une rue de 65 536 maisons : chacune contient un nombre de 0 à 255, et le processeur peut lire ou changer ce nombre en donnant le numéro de la maison.

On découpe cette rue en **pages** de 256 octets : la page 0 va de `$0000` à `$00FF`, la page 1 de `$0100` à `$01FF`, et ainsi de suite jusqu'à la page 255. Le numéro de page est simplement l'octet haut de l'adresse.

## La carte de la mémoire

| Adresses | Contenu |
|---|---|
| `$0000-$00FF` | **page zéro** : variables rapides du BASIC et du KERNAL |
| `$0100-$01FF` | **pile** du processeur |
| `$0200-$02FF` | tampon de saisie du BASIC |
| `$0300-$03FF` | variables du KERNAL et du graphisme ; `$0380-$03FF` est libre |
| `$0400-$7FFF` | programme et variables BASIC (31 743 octets) |
| `$8000-$9FFF` | fenêtre de 8 Ko sur la **mémoire étendue** (2 Mo en 256 banques) |
| `$A000-$BFFF` | fenêtre de 8 Ko sur la **mémoire vidéo** (256 Ko en 32 tranches) |
| `$C000-$E237` | le BASIC (mémoire morte, ROM) |
| `$E300-$F9F1` | le KERNAL, le graphisme et le son (ROM) |
| `$FE00-$FEFF` | les **registres des circuits** : écran, clavier, son, copie… |
| `$FFA0-$FFFF` | tables de sauts du KERNAL et vecteurs du processeur |

La mémoire morte (ROM) ne peut pas être modifiée : écrire dedans ne fait rien. Les registres des circuits ne sont pas de la mémoire ordinaire : écrire à l'adresse `$FE13` change la couleur du texte, lire `$FE20` donne la touche suivante du clavier. On en verra beaucoup.

## Où ranger son programme

Votre code doit aller dans une zone que personne d'autre n'utilise. Il y a trois bonnes solutions.

**La banque 255 de la mémoire étendue (conseillé).** La mémoire étendue de 2 Mo est vue par une fenêtre de 8 Ko, de `$8000` à `$9FFF`. Le BASIC n'utilise jamais la banque 255 : on y range son programme, puis on le lance par `BANK 255:SYS 32768` (32768 = `$8000`). L'assembleur de la page propose cette banque par défaut. C'est la solution utilisée dans presque tout ce manuel : 8 Ko sont déjà beaucoup pour un programme en assembleur.

**La fin de la page 3.** Les 128 octets de `$0380` à `$03FF` sont libres. C'est parfait pour une petite routine, et c'est là qu'on écrira le tout premier programme. On la lance par `SYS 896` (896 = `$0380`).

**Le haut de la mémoire BASIC.** On peut réserver la fin de la mémoire du BASIC en baissant sa limite, comme sur le C64 : `POKE 53,112:CLR` réserve les 4 Ko de `$7000` à `$7FFF` (112 = `$70`, l'octet haut de la nouvelle limite). Le BASIC dispose alors de 4 096 octets de moins. On lance le code par `SYS 28672`.

## La page zéro

Les adresses de `$0000` à `$00FF` ont un privilège : le processeur y accède avec des instructions plus courtes et plus rapides, et seules elles peuvent servir de **pointeurs** (chapitre 7). Elles sont donc précieuses, et le BASIC en utilise la plupart.

Sur le REBOOT 65, les adresses de page zéro libres sont `$90-$95`, `$97-$C5` et `$C7-$FA`. Ce manuel utilise `$B0` à `$BF`, une plage tranquille. Le C64 laissait `$FB-$FE` libres : ce n'est pas le cas ici, le KERNAL s'en sert.

## La pile

La page 1, de `$0100` à `$01FF`, est la **pile** : une réserve où le processeur range des octets de façon temporaire, comme une pile d'assiettes. On pose une assiette sur le dessus, on la reprend sur le dessus. Le processeur s'en sert pour se souvenir d'où il vient quand il appelle un sous-programme ; vous pouvez vous en servir pour mettre une valeur de côté. Le chapitre 8 y revient.

# Un premier programme avec le moniteur

## Le programme

Notre premier programme écrit la lettre « A » à l'écran. En assembleur, il tient en trois lignes :

```
        LDA #$41        ; mettre le nombre $41 (65, le code de « A ») dans A
        JSR $FFD2       ; appeler la routine du KERNAL qui écrit un caractère
        RTS             ; revenir au BASIC
```

Tout ce qui suit un point-virgule est un commentaire : l'assembleur l'ignore.

- `LDA #$41` signifie « LoaD Accumulator » : charger dans l'**accumulateur**, le registre principal du processeur, le nombre `$41`. Le `#` indique qu'il s'agit du nombre lui-même, et non de ce qu'il y a à l'adresse `$41`.
- `JSR $FFD2` signifie « Jump to SubRoutine » : appeler le sous-programme situé en `$FFD2`. C'est **CHROUT**, la routine du KERNAL qui écrit à l'écran le caractère dont le code est dans l'accumulateur. Elle est à la même adresse que sur le Commodore 64.
- `RTS` signifie « ReTurn from Subroutine » : revenir à qui nous a appelés, ici le BASIC.

## Le taper dans le moniteur

Cliquez sur le bouton **Moniteur** sous l'écran : une ligne de commande apparaît. La commande `a` (comme *assembler*) assemble une instruction à l'adresse donnée. Tapez, en validant chaque ligne par Entrée :

```
a 0380 LDA #$41
a 0382 JSR $FFD2
a 0385 RTS
```

Le moniteur prépare chaque fois l'adresse suivante : `LDA #$41` occupe deux octets (`$0380` et `$0381`), `JSR $FFD2` en occupe trois. Vérifiez votre travail avec `d 0380 0385` (*désassembler*) : le moniteur relit la mémoire et retraduit les octets en instructions.

![Le moniteur après l'assemblage et le désassemblage du premier programme](images/panneau_moniteur.png){width=14cm}

## Le lancer

Tapez `g 0380` dans le moniteur (*go*). Le moniteur tape pour vous `SYS 896` dans le BASIC : l'instruction `SYS` du BASIC appelle un programme en langage machine à l'adresse donnée en décimal. La lettre A apparaît, puis `READY.` : le `RTS` a rendu la main au BASIC.

![SYS 896 écrit la lettre A](images/ecran_moniteur.png){width=11cm}

Vous pouvez aussi taper directement `SYS 896` dans le BASIC, autant de fois que vous voulez : le programme reste en mémoire.

## Ce qu'il y a vraiment en mémoire

Le désassemblage montre les octets que le processeur lit réellement :

```
$0380  A9 41      LDA #$41
$0382  20 D2 FF   JSR $FFD2
$0385  60         RTS
```

Le programme fait six octets : `A9 41 20 D2 FF 60`. `$A9` est le **code opération** de `LDA` avec une valeur immédiate ; `$41` est cette valeur. `$20` est le code de `JSR`, suivi de l'adresse `$FFD2`, rangée octet bas d'abord (`D2 FF`). `$60` est le code de `RTS`. Les abréviations comme `LDA` s'appellent des **mnémoniques** : elles n'existent que pour nous.

Essayez de changer la lettre : `a 0380 LDA #$42`, puis `g 0380`, et c'est un B qui s'écrit.

# L'assembleur de la page

## Pourquoi un éditeur

Le moniteur est parfait pour essayer une instruction, mais pénible pour un vrai programme : il faut calculer les adresses à la main, et un oubli oblige à tout décaler. L'**assembleur** de la page permet d'écrire un programme complet, avec des noms à la place des adresses, et de le placer en mémoire d'un clic.

Cliquez sur **Assembleur** : un éditeur s'ouvre, avec un exemple déjà écrit. Cliquez sur **Assembler et charger**, puis tapez dans le BASIC la commande indiquée, `BANK 255:SYS 32768`.

![Le panneau Assembleur, après « Assembler et charger »](images/panneau_assembleur.png){width=14cm}

## Le premier vrai programme

Voici une version de cet exemple, avec un message accentué :

{{bonjour.s}}

Ce qui donne à l'écran :

```
BANK 255:SYS 32768
Bonjour de l'assembleur ! Ça marche.
```

Lisons-le ligne par ligne.

- `CHROUT = $FFD2` définit une **constante** : partout où l'on écrira `CHROUT`, l'assembleur mettra `$FFD2`. Le programme devient lisible.
- `* = $8000` dit à l'assembleur où placer ce qui suit : ici au début de la fenêtre de mémoire étendue. Le champ « Banque » du panneau précise laquelle des 256 banques (255 par défaut).
- `LDX #0` met 0 dans le registre **X**, qui va compter les caractères.
- `BOUCLE:` est une **étiquette** : un nom donné à l'adresse de l'instruction qui suit. On pourra y revenir par son nom.
- `LDA MESSAGE,X` charge dans A l'octet situé à l'adresse `MESSAGE` + X : le caractère numéro X du message.
- `BEQ FIN` (« Branch if EQual ») saute à `FIN` si le caractère lu vaut 0 : c'est la marque de fin du message.
- `JSR CHROUT` écrit le caractère.
- `INX` ajoute 1 à X ; `BNE BOUCLE` (« Branch if Not Equal ») revient à `BOUCLE` tant que X n'est pas revenu à 0.
- `FIN: RTS` revient au BASIC.
- `.text "…"` range les codes des caractères du message, accents compris (en ISO-8859-15, le jeu de caractères de la machine), et `.byte 13, 0` ajoute un retour à la ligne (code 13) et le 0 final.

## La syntaxe de l'assembleur

| Écriture | Sens |
|---|---|
| `ETIQUETTE:` | donne un nom à l'adresse courante |
| `NOM = valeur` | définit une constante |
| `* = $8000` | place la suite à cette adresse |
| `.byte 1, $20, 'A'` | range des octets |
| `.word $1234, ETIQ` | range des mots de 16 bits (octet bas d'abord) |
| `.text "Été"` | range les codes des caractères |
| `.res 64` | réserve 64 octets (à zéro) |
| `; commentaire` | ignoré jusqu'au bout de la ligne |
| `$FF`, `%1010`, `255`, `'A'` | hexadécimal, binaire, décimal, code d'un caractère |
| `<VALEUR`, `>VALEUR` | octet bas, octet haut |
| `+ - * /`, `& \| ^`, `<< >>` | calculs faits par l'assembleur, avant l'exécution |

Les mnémoniques peuvent être écrits en minuscules ou en majuscules. Une étiquette se termine par deux-points ; la colonne n'a pas d'importance, mais l'usage est d'aligner les instructions pour la lisibilité.

Le bouton **Enregistrer la source** télécharge le programme dans un fichier `.s` ; **Ouvrir…**, ou un fichier `.s` déposé sur la page, le recharge. Après l'assemblage, la liste des **symboles** donne l'adresse de chaque étiquette : précieux pour savoir où est quoi.

Si l'assembleur trouve une erreur, il l'indique avec son numéro de ligne et ne charge rien.

# Les registres et les drapeaux

## Les registres

Le 65C02 a très peu de mémoire à lui : six **registres**.

| Registre | Taille | Rôle |
|---|---|---|
| A | 8 bits | l'**accumulateur** : les calculs se font dedans |
| X | 8 bits | **index** : compter, parcourir un tableau |
| Y | 8 bits | **index** : même rôle que X |
| S | 8 bits | **pointeur de pile** : où en est la pile |
| P | 8 bits | **état** : les drapeaux |
| PC | 16 bits | **compteur ordinal** : adresse de la prochaine instruction |

On ne touche presque jamais à S et à PC directement : le processeur s'en occupe. Pour A, X et Y, on dispose d'instructions pour charger (`LDA`, `LDX`, `LDY`), ranger en mémoire (`STA`, `STX`, `STY`), recopier d'un registre à l'autre (`TAX`, `TAY`, `TXA`, `TYA`), augmenter ou diminuer de 1 (`INX`, `INY`, `DEX`, `DEY`, et `INC A`, `DEC A` sur le 65C02).

## Les drapeaux

Le registre P contient des **drapeaux** : des bits qui notent ce qui s'est passé lors de la dernière opération. Quatre sont essentiels :

| Drapeau | Nom | Mis à 1 quand… |
|---|---|---|
| Z | zéro | le résultat vaut 0 |
| N | négatif | le bit 7 du résultat est à 1 |
| C | retenue (*carry*) | une addition déborde au-delà de 255, ou une comparaison trouve « plus grand ou égal » |
| V | débordement | une addition de nombres signés sort de −128 à +127 |

Presque toutes les instructions qui changent un registre mettent à jour Z et N. C'est ce qui permet de prendre des décisions : après `LDA MESSAGE,X`, Z vaut 1 si l'octet lu est 0, et `BEQ` le teste.

## Comparer et brancher

`CMP`, `CPX` et `CPY` comparent un registre à une valeur, sans rien changer d'autre que les drapeaux. Les **branchements** sautent selon l'état d'un drapeau :

| Instruction | Saute si… | Après `CMP valeur`, cela veut dire |
|---|---|---|
| `BEQ` | Z = 1 | registre = valeur |
| `BNE` | Z = 0 | registre ≠ valeur |
| `BCS` | C = 1 | registre ≥ valeur (sans signe) |
| `BCC` | C = 0 | registre < valeur (sans signe) |
| `BMI` | N = 1 | bit 7 du résultat à 1 |
| `BPL` | N = 0 | bit 7 du résultat à 0 |
| `BVS` / `BVC` | V = 1 / V = 0 | débordement signé |
| `BRA` | toujours | (65C02) |

Un branchement ne peut sauter qu'à 127 octets en avant ou 128 en arrière. Pour aller plus loin, on utilise `JMP adresse`, qui saute n'importe où, sans condition.

## Un exemple : les chiffres de 0 à 9

{{chiffres.s}}

Résultat : `0123456789`.

`'0'` est le code du caractère « 0 » (48). Le registre X sert de compteur ; `TXA` le recopie dans A pour que `CHROUT` l'écrive. `CPX #'9'+1` compare X à 58 : l'assembleur fait l'addition lui-même. Tant que X n'a pas atteint 58, Z vaut 0 et `BNE` repart en arrière.

## Exercice

Modifiez le programme pour qu'il écrive l'alphabet, de A à Z.

# Les modes d'adressage

## Où est la donnée ?

Une instruction comme `LDA` peut aller chercher son octet de bien des façons : c'est le **mode d'adressage**. C'est l'une des grandes forces du 6502.

| Mode | Écriture | L'octet est… |
|---|---|---|
| immédiat | `LDA #$41` | le nombre lui-même |
| absolu | `LDA $8040` | à l'adresse `$8040` |
| page zéro | `LDA $B0` | à l'adresse `$00B0` (plus court et plus rapide) |
| absolu indexé | `LDA $8040,X` ou `,Y` | à l'adresse `$8040` + X (ou + Y) |
| page zéro indexé | `LDA $B0,X` | à l'adresse `$B0` + X, en restant en page zéro |
| indirect indexé | `LDA ($B0),Y` | à l'adresse rangée en `$B0-$B1`, plus Y |
| indexé indirect | `LDA ($B0,X)` | à l'adresse rangée en `$B0+X` et `$B1+X` |
| indirect (65C02) | `LDA ($B0)` | à l'adresse rangée en `$B0-$B1` |
| accumulateur | `ASL A` | dans A |
| implicite | `INX`, `RTS` | (pas de donnée) |

L'assembleur choisit lui-même la forme courte (page zéro) quand l'adresse est inférieure à `$100`.

## Les pointeurs

Le mode **indirect indexé**, `(pointeur),Y`, est le plus puissant. Deux octets de la page zéro contiennent une adresse : c'est un **pointeur**. L'instruction va lire à cette adresse, plus Y. En changeant le pointeur, on peut faire travailler la même boucle sur n'importe quelle zone de la mémoire.

Voici un sous-programme `ECRIRE` qui écrit n'importe quel texte, dont on lui donne l'adresse :

{{ecrire.s}}

Résultat :

```
Première ligne,
deuxième ligne.
```

Avant d'appeler `ECRIRE`, on met l'octet bas de l'adresse du texte dans A (`#<LIGNE1`) et l'octet haut dans Y (`#>LIGNE1`). `ECRIRE` les range dans le pointeur `PTR` (`$B0` et `$B1`), puis lit le texte avec `LDA (PTR),Y`, Y allant de 0 jusqu'au 0 final.

Un pointeur doit toujours être en page zéro. C'est pourquoi on réserve `$B0`, `$B1`… pour ses propres pointeurs.

## Exercice

Écrivez un programme qui écrit un texte à l'envers, du dernier caractère au premier. Indice : `ETIQUETTE-1,X` et `DEX`.

# Sous-programmes et pile

## JSR et RTS

`JSR adresse` saute à un sous-programme et se souvient d'où il vient ; `RTS` y revient. Pour se souvenir, `JSR` range l'adresse de retour (deux octets) sur la **pile**, et `RTS` les reprend. Un sous-programme peut en appeler un autre, qui en appelle un autre : chaque `JSR` empile, chaque `RTS` dépile, et tout revient dans l'ordre.

Quand votre programme est lancé par `SYS`, c'est le BASIC qui a fait le premier `JSR` : votre `RTS` final y revient.

Une astuce courante : quand la dernière chose que fait un sous-programme est d'en appeler un autre, on écrit `JMP` au lieu de `JSR` suivi de `RTS`. Le `RTS` du sous-programme appelé reviendra directement à notre appelant. On l'utilise dans plusieurs exemples (`JMP CHROUT`).

## Mettre de côté : PHA et PLA

`PHA` (« PusH A ») pose A sur la pile, `PLA` (« PuLl A ») le reprend. Le 65C02 a aussi `PHX`, `PLX`, `PHY`, `PLY` pour X et Y, et `PHP`, `PLP` pour les drapeaux. C'est la façon la plus simple de garder une valeur pendant qu'on se sert du registre pour autre chose. Le sous-programme `HEXA` du chapitre suivant le fait.

La règle d'or : **autant de retraits que de dépôts**. Un `PHA` oublié avant un `RTS`, et le processeur prend votre octet pour une adresse de retour : le programme part n'importe où.

## Ce que préservent les routines

Ne supposez jamais qu'un sous-programme garde vos registres intacts. Les routines du KERNAL comme `CHROUT` peuvent changer A, X ou Y : si vous avez besoin d'une valeur après l'appel, rangez-la en mémoire ou sur la pile avant. C'est pourquoi l'exemple du clavier (chapitre 10) range la touche lue dans `DERNIER` avant d'appeler `CHROUT`.

# Calculer

## Additionner avec ADC

`ADC` (« ADd with Carry ») ajoute à A une valeur **et la retenue C**. Il faut donc mettre la retenue à zéro avant une addition simple, avec `CLC` (« CLear Carry ») :

```
        CLC
        LDA #200
        ADC #100        ; A = 44 (300 - 256), et C = 1 : ça a débordé
```

Cette retenue est précieuse : elle permet d'additionner des nombres aussi grands qu'on veut, octet par octet. On additionne les octets bas, puis les octets hauts **avec** la retenue des octets bas.

## Soustraire avec SBC

`SBC` (« SuBtract with Carry ») soustrait une valeur et l'inverse de la retenue. Avant une soustraction simple, on met donc C à 1 avec `SEC` (« SEt Carry »). Après la soustraction, C vaut 0 s'il a fallu « emprunter » (résultat négatif).

## Un exemple sur 16 bits, écrit en hexadécimal

{{hexa.s}}

Résultat : `$1715`, soit 4 848 + 1 061 = 5 909.

Le sous-programme `HEXA` mérite qu'on s'y arrête : il écrit un octet en deux chiffres hexadécimaux, ce qui sert sans cesse pour vérifier ce que contient la mémoire.

- `LSR A`, quatre fois, décale les bits de A vers la droite : les quatre bits du haut descendent en bas. A vaut alors de 0 à 15 : c'est le premier chiffre.
- `LDA CHIFFRES,X` va chercher le caractère correspondant dans le texte `"0123456789ABCDEF"` : une **table**, la façon la plus rapide de convertir.
- `AND #%00001111` ne garde que les quatre bits du bas : le second chiffre.

## Décaler les bits : multiplier et diviser par 2

| Instruction | Effet | En arithmétique |
|---|---|---|
| `ASL` | décale à gauche, le bit 7 part dans C, un 0 entre à droite | × 2 |
| `LSR` | décale à droite, le bit 0 part dans C, un 0 entre à gauche | ÷ 2 (arrondi en dessous) |
| `ROL` | comme `ASL`, mais C entre à droite | × 2 sur plusieurs octets |
| `ROR` | comme `LSR`, mais C entre à gauche | ÷ 2 sur plusieurs octets |

Le 65C02 n'a pas d'instruction de multiplication. On multiplie en combinant décalages et additions. Par exemple, pour trouver où commence la rangée y de l'écran, il faut y × 320. Or 320 = 256 + 64 : y × 256 consiste simplement à mettre y dans l'octet haut, et y × 64 s'obtient par six `ASL`. Le projet du chapitre 15 le fait ainsi.

## Masquer les bits : AND, ORA, EOR

| Instruction | Chaque bit du résultat vaut 1 si… | Usage |
|---|---|---|
| `AND` | les deux bits sont à 1 | **éteindre** des bits : `AND #%00001111` garde les 4 bits du bas |
| `ORA` | l'un des deux est à 1 | **allumer** des bits : `ORA #%10000000` met le bit 7 à 1 |
| `EOR` | les deux bits sont différents | **inverser** des bits : `EOR #$FF` inverse tout |

## Exercice

Modifiez l'exemple pour calculer `$1715 - $0425`. Le résultat doit être `$12F0`.

# Le texte et le clavier

## Écrire : CHROUT

`JSR $FFD2` écrit le caractère dont le code est dans A, à la position du curseur, comme `PRINT CHR$(A);` en BASIC. Il comprend les mêmes codes de contrôle que le C64 :

| Code | Effet |
|---|---|
| 13 | retour à la ligne |
| 147 | effacer l'écran |
| 19 | curseur en haut à gauche |
| 17, 145, 29, 157 | curseur en bas, en haut, à droite, à gauche |
| 18, 146 | inverse vidéo oui, non |
| 5, 28, 30, 31, 144, 158… | changer la couleur de l'encre (blanc, rouge, vert, bleu, noir, jaune…) |

## Les registres de la console

On peut aussi régler la console directement par ses registres :

| Adresse | Rôle |
|---|---|
| `$FE11` | colonne du curseur (0 à 39) |
| `$FE12` | rangée du curseur (0 à 19) |
| `$FE13` | couleur de l'encre (0 à 255) |
| `$FE14` | couleur du fond du texte (0 à 255) |
| `$FE15` | bit 0 curseur visible, bit 1 inverse, bit 2 texte sans fond |

{{couleur.s}}

![Un texte jaune au milieu de l'écran](images/couleur.png){width=11cm}

« ÉCRIT EN JAUNE » fait 14 caractères : pour le centrer sur 40 colonnes, on commence à la colonne (40 − 14) / 2 = 13.

## Lire le clavier : GETIN

`JSR $FFE4` (GETIN) met dans A le code de la touche suivante, ou 0 si aucune touche n'attend. Elle n'attend pas : pour attendre une touche, on boucle tant que A vaut 0.

{{clavier.s}}

En tapant « a », « Z », « é », « 9 » puis « q » :

```
a=097
Z=090
é=233
9=057
```

Le sous-programme `DECIMAL` écrit un nombre en décimal sans aucune multiplication : il compte combien de fois on peut retirer 100, puis 10. À chaque `SBC` qui passe sous zéro, C tombe à 0 et la boucle s'arrête ; on rajoute alors ce qu'on a retiré de trop. Le compteur X part de `'0'-1` pour que son premier `INX` donne `'0'`.

Le clavier peut aussi se lire par ses registres : `$FE20` donne la touche suivante (0 si aucune) et `$FE21` le nombre de touches en attente.

## La touche Échap

Un programme en assembleur qui boucle ne s'arrête pas tout seul : le BASIC ne regarde plus la touche Échap. Deux solutions :

- lire le registre `$FE22`, qui vaut 1 si Échap a été pressée (et revient à 0 quand on le lit), puis finir proprement par `RTS` ;
- appeler `JSR $FFE1` (STOP) : si Échap a été pressée, le programme s'arrête net et le BASIC écrit `BREAK`, comme pour un programme BASIC.

Prenez l'habitude de toujours prévoir une sortie dans vos boucles sans fin. Sinon, il ne reste que le bouton **Réinitialiser**.

# Dessiner

L'écran du REBOOT 65 est une image de 320 × 200 pixels, chacun d'un octet : le numéro de sa couleur, de 0 à 255. Il y a trois façons de dessiner en assembleur, de la plus simple à la plus rapide.

## Avec les routines du KERNAL

Le KERNAL offre les routines du BASIC graphique, dans une table de sauts. Leurs paramètres se placent dans la page 3, en nombres de 16 bits (octet bas d'abord, coordonnées signées) :

| Routine | Adresse | Paramètres |
|---|---|---|
| GPLOT : un pixel | `$FFA0` | GX `$0310`, GY `$0312`, GCOUL `$0314` |
| GLINE : un segment | `$FFA3` | GX1 `$0316`, GY1 `$0318`, GX2 `$031A`, GY2 `$031C`, GCOUL |
| GBOX : un rectangle | `$FFA6` | GX1, GY1, GX2, GY2, GCOUL, GPLEIN `$0315` (0 contour, 1 plein) |
| GCERCLE : un cercle | `$FFA9` | GCX `$0328`, GCY `$032A`, GR `$032C`, GCOUL, GPLEIN |
| GLIRE : lire un pixel | `$FFAC` | GX, GY ; la couleur revient dans A |

GLINE ne change pas ses paramètres : on peut tracer plusieurs segments en ne changeant que ce qui bouge. GBOX en contour, elle, s'en sert pour tracer ses quatre côtés : remettez-les avant de la rappeler. Les routines dessinent sur la page choisie par `$FE31`, et ignorent ce qui sort de l'écran.

{{rayons.s}}

![Rayons, disque et cadre tracés par les routines du KERNAL](images/rayons.png){width=11cm}

Remarquez la comparaison sur 16 bits de `GX2` avec 320 : on compare d'abord les octets hauts ; s'ils sont égaux, on compare les octets bas.

## Directement dans la mémoire vidéo

Les routines sont commodes, mais elles calculent l'adresse de chaque pixel. Pour remplir l'écran d'un motif, on écrit soi-même dans la mémoire vidéo.

Les 256 Ko de mémoire vidéo contiennent quatre pages d'écran ; la page n commence à l'adresse n × 65 536. Dans une page, le pixel (x, y) est à l'adresse **y × 320 + x**, un nombre de 16 bits. Le processeur ne voit pas directement ces 256 Ko : il y a deux portes d'accès.

**Le port de données.** On écrit une adresse de mémoire vidéo sur 3 octets en `$FE32-$FE34`, puis chaque écriture en `$FE35` dépose un octet et **avance l'adresse de 1** toute seule. Pour remplir des pixels qui se suivent, c'est idéal : une seule instruction `STA $FE35` par pixel.

**La fenêtre `$A000`.** Le registre `$FE01` choisit une tranche de 8 Ko de la mémoire vidéo, qui apparaît de `$A000` à `$BFFF`. La page 0 occupe les tranches 0 à 7. On peut alors utiliser tous les modes d'adressage, comme sur de la mémoire ordinaire.

Le programme suivant écrit 64 000 pixels par le port de données. La couleur de chaque pixel est calculée à partir de x et de y avec un `EOR` : c'est le célèbre motif « x XOR y ». Il prépare d'abord une palette en dégradé pour les couleurs 128 à 255, et termine par une animation (expliquée plus loin).

{{motif.s}}

![Le motif x XOR y, en dégradé de couleurs](images/motif.png){width=11cm}

Le motif complet s'écrit en un huitième de seconde environ : la boucle intérieure prend 16 cycles par pixel. La même chose en BASIC avec `PSET` prendrait plusieurs minutes.

## Le circuit de copie

Pour remplir ou copier de grandes zones, la machine a un **circuit de copie** qui travaille à un octet par cycle, sans que le processeur ait à boucler. On lui donne une destination, une source, une longueur (3 octets chacune), et on écrit le numéro de la commande en `$FE5A` :

| Commande | Effet |
|---|---|
| 1 | remplir la mémoire vidéo avec la valeur `$FE59` |
| 2 | copier de la mémoire vidéo vers la mémoire vidéo |
| 3 / 4 | copier de la mémoire étendue vers la vidéo / l'inverse |
| 5 / 6 | remplir / copier dans la mémoire étendue |
| 7 | copier de la mémoire étendue vers la palette |
| 8 | faire tourner des couleurs de la palette (`ROTATE`) |
| 9 | fondu entre deux palettes (`FADE`) |

Le processeur attend la fin de la copie avant de passer à l'instruction suivante. Ce programme remplit tout l'écran de rouge, puis trace une ligne blanche par la fenêtre `$A000` :

{{remplir.s}}

![L'écran rempli par le circuit de copie, et une ligne posée par la fenêtre $A000](images/remplir.png){width=11cm}

## Les couleurs

La palette associe à chaque numéro de couleur un rouge, un vert et un bleu, de 0 à 255. On écrit le numéro de la couleur en `$FE36`, puis on écrit en `$FE37` le rouge, le vert et le bleu, dans cet ordre ; une quatrième écriture passe à la couleur suivante. C'est ainsi que le programme du motif remplit 128 couleurs d'un coup. On peut aussi relire la palette par `$FE37`.

Changer la palette change instantanément tout l'écran, sans redessiner un pixel. La commande 8 du circuit de copie fait **tourner** une plage de couleurs : c'est le **cycle de palette**, l'effet que l'on voit dans la dernière partie du motif. La destination donne la première couleur, la source la dernière, la longueur le nombre de crans (négatif : dans l'autre sens).

## Se caler sur l'image

L'écran est redessiné 50 fois par seconde. À chaque image, le KERNAL ajoute 1 à l'octet `$0301`. Pour attendre l'image suivante :

```
        LDA $0301       ; le compteur maintenant
ATT:    CMP $0301       ; a-t-il changé ?
        BEQ ATT         ; pas encore : on attend
```

Ce compteur est mis à jour par une interruption : si votre programme interdit les interruptions (`SEI`), il s'arrête, et l'horloge `TI` du BASIC aussi. Une animation calée ainsi avance à exactement 50 images par seconde, et l'image ne se déchire pas pendant qu'on la modifie. Pour animer une scène compliquée sans scintillement, on dessine sur une page cachée (`$FE31`) pendant que l'on en montre une autre (`$FE30`), puis on échange les deux juste après le changement d'image.

## Exercice

Avec GBOX, tracez un rectangle jaune plein de (100, 50) à (219, 149).

# Le son

Le circuit sonore a 8 voix. Chacune a 8 registres, à partir de `$FE60` pour la voix 0, `$FE68` pour la voix 1, et ainsi de suite :

| Registre | Rôle |
|---|---|
| +0, +1 | fréquence en **quarts de hertz** (440 Hz → 1760) |
| +2 | contrôle : bits 0-1 forme d'onde (0 triangle, 1 dent de scie, 2 impulsion, 3 bruit) ; bit 7 **porte** (1 : la note sonne, 0 : elle s'éteint) |
| +3 | largeur d'impulsion (128 : onde carrée) |
| +4 | attaque (4 bits hauts) et déclin (4 bits bas) |
| +5 | maintien (4 bits hauts) et relâchement (4 bits bas) |
| +6 | volume (0 à 255) |
| +7 | panoramique (0 gauche, 128 centre, 255 droite) |

Une note se joue en trois temps : on règle la fréquence, on ouvre la porte (bit 7 à 1), puis on la referme. Entre les deux, l'**enveloppe** (attaque, déclin, maintien, relâchement) façonne le son comme sur le SID du Commodore 64.

{{arpege.s}}

La table `NOTES` montre l'intérêt des calculs de l'assembleur : on écrit `262*4`, et c'est l'assembleur qui calcule 1048. Le sous-programme `ATTENDRE` utilise le compteur d'images pour mesurer le temps : 12 images font 0,24 seconde.

Le son ne démarre dans le navigateur qu'après un premier clic ou une première touche, et le bouton **Son** peut le couper.

## Exercice

Rejouez l'arpège une octave plus bas (fréquences divisées par 2), avec une onde triangle (forme 0).

# La mémoire étendue

## Les banques

La mémoire étendue fait 2 Mo, soit 256 **banques** de 8 Ko. Une seule est visible à la fois, de `$8000` à `$9FFF` : son numéro est dans le registre `$FE00`. C'est ce que fait `BANK n` en BASIC. Écrire `LDA #3`, `STA $FE00`, et la banque 3 apparaît : l'adresse `$8000` correspond alors à l'octet 3 × 8192 = 24 576 de la mémoire étendue.

Les images converties par la page (`SHOW`), les sons (`SAMPLE`) et les palettes de `FADE` sont rangés en mémoire étendue : vos programmes peuvent les lire et les modifier.

## Le piège du code en banque 255

Si votre programme est rangé dans la banque 255 et qu'il change de banque, il **se fait disparaître lui-même** : l'instruction suivante est lue dans la nouvelle banque. Trois façons de l'éviter :

- ne pas changer de banque, et accéder à la mémoire étendue par le **circuit de copie** (commandes 3 à 7), qui prend des adresses sur 3 octets ;
- placer la partie qui change de banque en page 3 (`$0380-$03FF`) ou dans la mémoire réservée au-dessus du BASIC (`POKE 53,112:CLR`) ;
- remettre la banque 255 avant de revenir au code : un sous-programme en page 3 peut changer de banque, lire, puis remettre 255 avant son `RTS`.

# Mélanger BASIC et assembleur

Le BASIC et l'assembleur se complètent bien : le BASIC pour préparer, calculer, poser des questions ; l'assembleur pour ce qui doit être rapide.

- **Lancer** : `SYS adresse` appelle le code ; son `RTS` revient au BASIC, qui continue l'instruction suivante.
- **Passer des valeurs** : le BASIC dépose des nombres en mémoire par `POKE`, et le code les lit. Une adresse libre de la page zéro est idéale : `POKE 179,48` met 48 en `$B3`.
- **Récupérer des résultats** : le code range ses résultats en mémoire, le BASIC les lit par `PEEK`.

Les nombres passés par `POKE` vont de 0 à 255. Pour un nombre plus grand, on le coupe en deux : `POKE 180,N AND 255:POKE 181,INT(N/256)`.

Le projet du chapitre suivant utilise ce principe.

# Projet : un champ d'étoiles

## L'idée

Des étoiles traversent l'écran de gauche à droite, à trois vitesses : les plus rapides sont blanches, les plus lentes gris foncé. On a l'impression de voyager dans l'espace. Le BASIC choisit le nombre d'étoiles, l'assembleur les anime à 50 images par seconde.

À chaque image, pour chaque étoile : on efface le pixel à son ancienne place, on avance l'étoile de sa vitesse, et on la redessine. Quand une étoile sort à droite, elle repart à gauche sur une nouvelle rangée tirée au hasard.

## Le programme BASIC

```
10 CLS 0:POKE 179,64
20 BANK 255:SYS 32768
30 PRINT "FIN"
```

`CLS 0` efface l'écran en noir ; `POKE 179,64` demande 64 étoiles (179 = `$B3`) ; `SYS 32768` lance l'animation. Quand on presse Échap, le programme assembleur revient, et le BASIC écrit « FIN ».

## Le programme assembleur

{{etoiles.s}}

![Le champ d'étoiles](images/etoiles.png){width=11cm}

## Comment il marche

**Les données.** Chaque étoile a six octets, rangés dans six tableaux de 64 cases réservés par `.res` : `XL` et `XH` (sa position x, sur 16 bits, car x va jusqu'à 319), `RL` et `RH` (l'adresse du début de sa rangée, y × 320), `VIT` (sa vitesse) et `COUL` (sa couleur). L'étoile numéro I est à la case I de chaque tableau : `LDA XL,X` avec X = I.

**Le hasard.** Chaque lecture de `$FE07` donne un octet au hasard. Pour une rangée de 0 à 199, on tire un octet et on recommence tant qu'il vaut 200 ou plus.

**L'adresse d'une rangée.** `NOUVELLE` calcule y × 320 = y × 256 + y × 64. Pour y × 256, il suffit de mettre y dans l'octet haut. Pour y × 64, six décalages `ASL A` / `ROL ADR+1` : le bit qui sort de A à gauche entre dans `ADR+1` par la retenue. On additionne enfin les deux octets hauts.

**L'adresse d'un pixel.** `ADRESSE` additionne la rangée et x sur 16 bits, et dépose le résultat dans le port `$FE32-$FE33` (le troisième octet, `$FE34`, reste à 0 : page 0). Une seule écriture en `$FE35` pose alors le pixel.

**Le rythme.** La boucle principale attend chaque nouvelle image grâce à `$0301`, et vérifie Échap par `$FE22` après chaque image.

## Pour aller plus loin

- Faites venir les étoiles de la droite vers la gauche.
- Ajoutez une quatrième vitesse, avec sa couleur.
- Faites lire au BASIC, après la fin, le nombre d'images affichées : comptez-les dans deux octets de page zéro et lisez-les par `PEEK`.
- Ajoutez un son de vent : une voix sonore en bruit (forme 3), dont le volume suit le nombre d'étoiles.

# Trouver ses erreurs

## Ce qui arrive quand ça ne marche pas

Un programme en assembleur qui se trompe ne s'arrête pas avec un message. Il peut écrire n'importe quoi, ne jamais revenir, ou revenir au BASIC sans avoir rien fait. Il faut donc des outils et de la méthode.

## BRK : un point d'arrêt

L'instruction `BRK` arrête le programme et revient au BASIC en écrivant son adresse :

```
BANK 255:SYS 32768
BRK $8002
READY.
```

Placez un `BRK` à l'endroit où vous voulez vérifier que le programme passe bien. Avancez-le pas à pas, et vous saurez jusqu'où tout va bien. La mémoire reste telle quelle après le `BRK` : vous pouvez ensuite y regarder vos variables avec le moniteur.

## Le moniteur

| Commande | Usage |
|---|---|
| `m 00B0 00BF` | voir vos variables en page zéro |
| `x 1FE000 1FE0FF` | voir la banque 255 de la mémoire étendue (adresse sur 21 bits) |
| `d 8000 8040` | relire votre code désassemblé : est-ce bien ce que vous pensiez ? |
| `r` | les registres du processeur |
| `: 0380 A9 41 60` | écrire des octets à la main |

Le moniteur fonctionne même pendant qu'un programme tourne : on peut regarder un compteur avancer.

## Les erreurs les plus fréquentes

| Symptôme | Cause probable |
|---|---|
| le programme ne revient jamais | une boucle sans sortie, ou un `RTS` oublié ; il reste le bouton Réinitialiser |
| un calcul est faux d'une unité | `CLC` oublié avant `ADC`, ou `SEC` avant `SBC` |
| le programme part n'importe où après un `RTS` | la pile est déséquilibrée : un `PHA` sans `PLA` |
| le BASIC se comporte bizarrement après le `SYS` | le programme a écrit dans la page zéro du BASIC ; utilisez `$B0-$BF` |
| « branchement trop loin » à l'assemblage | une branche ne va qu'à 127 octets ; inversez la condition et ajoutez un `JMP` |
| `#` oublié | `LDA 65` lit l'adresse 65, alors que `LDA #65` charge le nombre 65 |
| le code disparaît en changeant de banque | voir le chapitre 13 |
| une valeur change après un `JSR CHROUT` | les routines du KERNAL ne gardent pas les registres |

# Annexe A — Les instructions du 65C02 {-}

Les drapeaux indiqués sont ceux que l'instruction modifie.

## Charger, ranger, transférer

| Instruction | Effet | Drapeaux |
|---|---|---|
| `LDA`, `LDX`, `LDY` | charger un registre | N Z |
| `STA`, `STX`, `STY` | ranger un registre en mémoire | — |
| `STZ` | ranger 0 en mémoire (65C02) | — |
| `TAX`, `TAY`, `TXA`, `TYA` | recopier un registre dans un autre | N Z |
| `TSX`, `TXS` | lire, changer le pointeur de pile | N Z / — |

## Calculer

| Instruction | Effet | Drapeaux |
|---|---|---|
| `ADC` | A = A + valeur + C | N V Z C |
| `SBC` | A = A − valeur − (1 − C) | N V Z C |
| `INC`, `DEC` | mémoire (ou A) + 1, − 1 | N Z |
| `INX`, `INY`, `DEX`, `DEY` | registre + 1, − 1 | N Z |
| `AND`, `ORA`, `EOR` | et, ou, ou exclusif avec A | N Z |
| `ASL`, `LSR`, `ROL`, `ROR` | décalages et rotations | N Z C |
| `BIT` | teste A AND valeur ; copie les bits 7 et 6 de la valeur dans N et V | N V Z |
| `TSB`, `TRB` | allume, éteint en mémoire les bits de A (65C02) | Z |
| `RMB0`…`RMB7`, `SMB0`…`SMB7` | éteint, allume un bit d'un octet de page zéro (65C02) | — |

## Comparer et brancher

| Instruction | Effet | Drapeaux |
|---|---|---|
| `CMP`, `CPX`, `CPY` | compare A, X, Y à une valeur | N Z C |
| `BEQ`, `BNE` | saute si Z = 1, Z = 0 | — |
| `BCS`, `BCC` | saute si C = 1, C = 0 | — |
| `BMI`, `BPL` | saute si N = 1, N = 0 | — |
| `BVS`, `BVC` | saute si V = 1, V = 0 | — |
| `BRA` | saute toujours (65C02) | — |
| `BBR0`…`BBR7`, `BBS0`…`BBS7` | saute si un bit d'un octet de page zéro est à 0, à 1 (65C02) | — |
| `JMP` | saute à une adresse (aussi `JMP ($1234)` et `JMP ($1234,X)`) | — |

## Sous-programmes, pile, interruptions

| Instruction | Effet | Drapeaux |
|---|---|---|
| `JSR`, `RTS` | appeler un sous-programme, en revenir | — |
| `PHA`, `PLA` | empiler, dépiler A | — / N Z |
| `PHX`, `PLX`, `PHY`, `PLY` | empiler, dépiler X, Y (65C02) | — / N Z |
| `PHP`, `PLP` | empiler, dépiler les drapeaux | — / tous |
| `BRK` | arrêt : sur le REBOOT 65, écrit l'adresse et revient au BASIC | B I |
| `RTI` | retour d'interruption | tous |
| `SEI`, `CLI` | interdire, autoriser les interruptions | I |
| `WAI` | attendre la prochaine interruption (65C02) | — |

## Drapeaux et divers

| Instruction | Effet |
|---|---|
| `CLC`, `SEC` | C = 0, C = 1 |
| `CLV` | V = 0 |
| `CLD`, `SED` | mode décimal non, oui (calculs en décimal codé binaire) |
| `NOP` | ne rien faire (2 cycles) |
| `STP` | arrêter le processeur : à éviter, seule la réinitialisation le relance |

# Annexe B — Les registres des circuits {-}

| Adresse | Rôle |
|---|---|
| `$FE00` | banque de mémoire étendue visible en `$8000` |
| `$FE01` | tranche de mémoire vidéo visible en `$A000` |
| `$FE02` / `$FE03` | interruptions en attente / autorisées (bit 0 horloge 60 Hz, bit 1 image 50 Hz) |
| `$FE04-$FE06` | compteur de cycles |
| `$FE07-$FE0A` | octets au hasard |
| `$FE10` | console : écrire un caractère |
| `$FE11` / `$FE12` | colonne / rangée du curseur |
| `$FE13` / `$FE14` | couleur de l'encre / du fond du texte |
| `$FE15` | curseur visible, inverse, texte sans fond |
| `$FE20` / `$FE21` | clavier : touche suivante / nombre de touches |
| `$FE22` | 1 si Échap a été pressée (remis à 0 à la lecture) |
| `$FE30` / `$FE31` | page affichée / page de dessin (0 à 3) |
| `$FE32-$FE34` | adresse en mémoire vidéo |
| `$FE35` | donnée en mémoire vidéo (l'adresse avance) |
| `$FE36` / `$FE37` | numéro de couleur / composantes de la palette |
| `$FE50-$FE5A` | circuit de copie (destination, source, longueur, valeur, commande) |
| `$FE60-$FE9F` | son : 8 voix de 8 registres |
| `$FEA0-$FEAA` | canal d'échantillons |
| `$FEB0` | volume général |
| `$FEC0-$FECF` | copie de rectangle, pour les sprites (`BLIT`) : source, mode, largeur de ligne, largeur, hauteur, x, y, couleur transparente, commande |
| `$FED0-$FEDC` | polygones (`AREA`, `AREAFILL`) : x, y du sommet, commande (1 ajouter, 2 remplir, 3 contour, 4 vider, 5 pot de peinture `PAINT`, 6 cercle, 7 disque, 8 segment), couleur, nombre de sommets, rayon d'un cercle, x et y de l'autre extrémité d'un segment |
| `$FEE0-$FEE8` | texte au pixel près (`TEXT`) : x, y, encre, fond, mode, taille, caractère à écrire |
| `$FEE9-$FEED` | transitions entre pages (`WIPE`) : page, effet, durée, commande (lecture : 1 pendant la transition) |
| `$FEF0-$FEF7`, `$FEFF` | dégradé de palette (`RAMP`) : première et dernière couleur, teintes de départ et d'arrivée, commande |
| `$FEF8-$FEFB` | souris (`MOUSE`), en lecture : x (2 octets), y, boutons |

La description complète de chaque registre est dans le fichier `README.md` de la machine.

# Annexe C — Le KERNAL {-}

| Adresse | Nom | Rôle |
|---|---|---|
| `$FFD2` | CHROUT | écrire le caractère de A |
| `$FFE4` | GETIN | touche suivante dans A (0 si aucune) |
| `$FFCF` | CHRIN | lire une ligne au clavier, caractère par caractère |
| `$FFE1` | STOP | arrêter avec `BREAK` si Échap a été pressée |
| `$FFC0` - `$FFCC` | OPEN, CLOSE, CHKIN, CHKOUT, CLRCHN | fichiers de données, comme sur le C64 |
| `$FFE7` | CLALL | fermer tous les fichiers |
| `$FFA0` | GPLOT | un pixel |
| `$FFA3` | GLINE | un segment |
| `$FFA6` | GBOX | un rectangle |
| `$FFA9` | GCERCLE | un cercle |
| `$FFAC` | GLIRE | la couleur d'un pixel, dans A |

Variables utiles : compteur d'images en `$0301` (+1 à chaque image), horloge `TI` du BASIC en `$8D-$8F` (+1 tous les soixantièmes de seconde).

# Annexe D — Couleurs de départ {-}

| Numéros | Couleurs |
|---|---|
| 0 à 15 | les 16 couleurs du C64 : 0 noir, 1 blanc, 2 rouge, 3 cyan, 4 violet, 5 vert, 6 bleu, 7 jaune, 8 orange, 9 brun, 10 rose, 11 gris foncé, 12 gris, 13 vert clair, 14 bleu clair, 15 gris clair |
| 16 à 31 | 16 gris |
| 32 à 247 | un cube de couleurs : 32 + 36 × rouge + 6 × vert + bleu (chaque composante de 0 à 5) |
| 248 à 255 | 8 gris |

# Annexe E — Les codes des caractères {-}

Le REBOOT 65 utilise le jeu ISO-8859-15 : de 32 à 126, les codes ASCII habituels (`'A'` = 65, `'a'` = 97, `'0'` = 48, l'espace = 32) ; de 160 à 255, les lettres accentuées et les symboles (`é` = 233, `è` = 232, `à` = 224, `ç` = 231, `É` = 201, `À` = 192, `€` = 164, `œ` = 189, `Œ` = 188). Le code 255 s'affiche π, comme sur les Commodore. L'assembleur traduit lui-même les caractères de `.text "…"` et de `'é'`.

# Annexe F — Solutions des exercices {-}

## Chapitre 2

1. 16 = `$10` ; 100 = `$64` (6 × 16 + 4) ; 128 = `$80` ; 255 = `$FF`.
2. `$20` = 32 ; `$7F` = 127 ; `$C0` = 192 ; `$0400` = 4 × 256 = 1 024.
3. `$00` d'abord (l'octet bas), puis `$80` (l'octet haut).

## Chapitre 6 : l'alphabet

{{sol_lettres.s}}

## Chapitre 7 : un texte à l'envers

{{sol_envers.s}}

Résultat : `FITNETTA EVÈLÉ`. `FIN-TEXTE` est calculé par l'assembleur : c'est la longueur du texte. X va de cette longueur jusqu'à 1, d'où `TEXTE-1,X`.

## Chapitre 9 : soustraction sur 16 bits

{{sol_sous.s}}

## Chapitre 11 : un rectangle plein

{{sol_rectangle.s}}

## Chapitre 12 : l'arpège plus grave

Dans `arpege.s`, remplacez la table par `NOTES: .word 131*4, 165*4, 196*4, 262*4`, et la forme d'onde 2 par 0 : `LDA #%10000000` pour ouvrir la porte, `LDA #%00000000` pour la refermer.
