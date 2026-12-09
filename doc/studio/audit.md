# REBOOT 65 Creative Studio — audit technique préalable

Version auditée : **2026.12.08zg** (archive `REBOOT65-2026.12.08zg.zip`, 80 fichiers).
Date de l'audit : 9 décembre 2026. Aucune modification du code n'a été faite.

Méthode : lecture du code source réel (pas du manuel seul), reconstruction complète, suite de tests, mesures de performance et de déterminisme dans Node.js 22.

- `node outils/construire.js` : réussit ; la ROM et `index.html` reconstruits sont **identiques octet pour octet** à ceux de l'archive.
- `node outils/tests.js` : **159 vérifications réussies, 0 échec**.
- Les 8 exemples, lancés deux fois chacun pendant 10 s de temps machine : mémoire vive, mémoire vidéo et palette **identiques** d'une exécution à l'autre.

---

## 1. Architecture actuelle

### 1.1 Fichiers

| Couche | Fichiers | Lignes | Rôle |
|---|---|---|---|
| Processeur | `src/cpu65c02.js` | 346 | 65C02 WDC complet, interprète par `switch`, compteur de cycles |
| Machine | `src/machine.js` | 1 045 | mémoires, registres `$FE00-$FEFF`, console, circuits graphiques, son, fichiers, état |
| Police | `src/police.js` | 244 | police 8 × 10 ISO-8859-15, construite en JavaScript au démarrage |
| ROM | `src/basic.s`, `src/kernal.s`, `src/graphisme.s`, `src/son.s` | 9 212 | BASIC Microsoft modifié, KERNAL, 29 instructions ajoutées |
| Page | `src/ui.js`, `src/index.html` | 975 | affichage, clavier, souris, panneaux, fenêtres, publication |
| Outils de la page | `src/moniteur.js`, `outils/asm65.js`, `src/images.js` | 663 | moniteur, désassembleur, assembleur, conversion d'images |
| Construction | `outils/construire.js` | 69 | assemble la ROM, injecte tous les scripts dans **un seul** `index.html` (190 Ko) |
| Tests | `outils/tester.js`, `outils/tests.js` | 455 | machine sans navigateur, 159 vérifications |
| Origine | `origine/`, `outils/macro10.py`, `patcher_basic.py` | — | conversion vérifiée du source Microsoft |

### 1.2 Organisation JavaScript

- Chaque module est une fonction immédiate qui s'exporte à la fois en `module.exports` (Node) et en global (`window.Reboot65`, `window.Police`, `window.Moniteur`, `window.Images`). Pas de modules ES, pas de dépendance externe, pas de bundler : `construire.js` concatène les scripts dans des balises `<script>`.
- **La machine (`machine.js`) est indépendante de la page** : elle tourne dans Node (c'est ce qui rend les tests possibles). C'est l'acquis le plus précieux pour le studio.
- `ui.js` est un seul bloc de 813 lignes qui mélange affichage, clavier, son, état, vidéo, panneaux, fichiers, images, publication. Il n'y a pas de notion de module d'interface, ni de bus d'événements.

### 1.3 Boucle d'exécution et temps

- Fréquence 8 MHz. Une image machine = 160 000 cycles (50 Hz) ; horloge TI = 133 333 cycles (60 Hz).
- `requestAnimationFrame` → `m.executer(8000 × dt)`, `dt` plafonné à 100 ms (au-delà, la machine perd du temps, elle ne rattrape pas).
- À chaque fin d'image machine : interruption (`$FE02` bit 1), compteur `KIMAGE` (`$0301`), avance des transitions `WIPE`, puis `surImage()` qui fige l'image affichée et la palette (retour de trame : on ne voit jamais un dessin à moitié fait).
- **Le temps machine est déjà séparé du temps de l'hôte** : seule la quantité de cycles à exécuter dépend de l'horloge du navigateur. Les entrées (touches, souris) arrivent, elles, au rythme de l'hôte.

---

## 2. Fonctions disponibles (vérifiées dans le code)

| Domaine | Ce qui existe réellement | Où |
|---|---|---|
| **65C02** | jeu WDC complet (BBR/BBS, RMB/SMB, WAI, STP), mode décimal, IRQ/NMI/BRK, cycles par instruction | `cpu65c02.js` |
| **BASIC** | BASIC Microsoft 1.1 (variante PET), mots-clés en minuscules, 29 mots ajoutés (`$CC-$E8`), 31 743 octets libres | `basic.s`, `graphisme.s` |
| **Assembleur** | assembleur 65C02 complet (étiquettes, `.byte/.word/.text/.res/.align`, `<`/`>`), dans la page et en ligne de commande | `asm65.js` |
| **RAM** | 32 Ko (`$0000-$7FFF`), `$0380-$03FF` libre pour de petites routines | `machine.js` |
| **XRAM** | 2 Mo, 256 banques de 8 Ko visibles en `$8000` (`$FE00`) ; 32 emplacements d'images de 65 536 octets | `machine.js`, `ui.js` |
| **VRAM** | 256 Ko = 4 pages de 320 × 200 (64 000 o + 1 536 o libres chacune), fenêtre `$A000` (`$FE01`), accès séquentiel `$FE32-$FE35` | `machine.js` |
| **Palettes** | 256 entrées RVB 8 bits ; `PALETTE`, `RAMP` (circuit dégradé), `ROTATE` (DMA 8), `FADE` (DMA 9, entre deux palettes de 768 o en XRAM) | `machine.js`, `graphisme.s` |
| **Primitives** | `CLS PSET LINE BOX CIRCLE AREA AREAFILL PAINT POINT` ; segments, cercles, disques, polygones (pair-impair, centre des pixels) et pot de peinture **faits par un circuit** (coût en cycles ajouté d'un coup) | `machine.js` |
| **BLIT** | rectangle de VRAM ou XRAM vers la page de dessin, découpage, couleur transparente, miroirs H/V, pas de ligne libre | `copierRectangle()` |
| **TEXT** | texte au pixel près, police 8 × 10 **à chasse fixe**, agrandissement entier 1-8, avec ou sans fond | `texteCaractere()` |
| **Pages / transitions** | `PAGE vue,dessin`, `COPY`, `WIPE` (5 effets, asynchrone, en images machine), `SHOW` (image + palette depuis la XRAM) | `machine.js` |
| **Son** | 8 voix (triangle, dent de scie, impulsion, bruit), ADSR à la SID, volume, panoramique ; 1 canal d'échantillons 8 bits depuis la XRAM ; durées de notes décomptées par l'IRQ image | `Son`, `son.s` |
| **Interruptions** | IRQ horloge 60 Hz et image 50 Hz, masquables ; BRK affiche l'adresse ; NMI vide | `kernal.s` |
| **État** | `.r65` : en-tête JSON + RAM + XRAM + VRAM, gzip ; reprise cycle pour cycle ; signature de ROM | `sauverEtat()` |
| **Vidéo** | MediaRecorder sur une toile 1280 × 800, 50 i/s, son mêlé ; **en temps réel uniquement** | `ui.js` |
| **Fichiers** | `SAVE/LOAD/VERIFY`, fichiers de données (`OPEN … CLOSE`), import par glisser-déposer (`.prg .seq .bas .s .r65`, images, sons, binaires), le tout en **localStorage** | `ui.js` |
| **Images** | conversion en 320 × 200 : recadrage ou bandes, coupe médiane 240 couleurs + 16 fixes, Floyd-Steinberg en option | `images.js` |
| **Moniteur** | `m x d a : f r g h` : mémoire, XRAM, désassemblage, assemblage ligne à ligne, remplissage, registres | `moniteur.js` |
| **Publication** | page HTML autonome = copie de la page entière + programme BASIC + une tranche de XRAM ; écran seul en option | `ui.js` |

**Ce qui n'existe pas** (à ne pas supposer) : points d'arrêt, pas à pas, trace d'exécution, compteurs par sous-système, gestion de projet, notion de scène, ressource identifiée, horloge partagée entre outils, police modifiable par le programme, polices proportionnelles, son rendu hors temps réel, export vidéo hors temps réel.

---

## 3. Limites techniques

1. **Le son n'est pas cadencé par la machine.** `Son.generer()` est appelé par le `ScriptProcessorNode` (tampon de 2 048 échantillons) et lit les registres *au moment où l'hôte en a besoin*. Une note écrite par le programme est donc entendue avec un retard variable de 0 à ~46 ms. Le bruit utilise `Math.random()` : le son n'est **pas reproductible**. C'est le défaut le plus important pour un séquenceur synchronisé. (`ScriptProcessorNode` est en outre déclaré obsolète par les navigateurs.)
2. **La police n'est pas dans la machine.** `m.police` est un tableau JavaScript : un programme ne peut pas changer de police, l'état `.r65` ne la contient pas, et `TEXT` ne connaît que la chasse fixe 8 px × taille entière. Crénage, ligatures, proportionnelles : impossibles sans un circuit étendu.
3. **Stockage en localStorage** (~5 Mo pour tout le site, en base 64 : ~3,7 Mo utiles). Une image fait 64 Ko, 30 s de son à 11 kHz 330 Ko : un projet réel ne tiendra pas.
4. **La vidéo s'enregistre en temps réel** : l'onglet doit rester visible, une saccade de l'hôte passe dans le fichier.
5. **`ui.js` monolithique** : ajouter dix ateliers dans ce fichier le rendrait ingérable.
6. **La page publiée recopie toute la page** (`SOURCE_PAGE`) : si le studio est ajouté à `index.html`, chaque œuvre publiée embarquera le studio entier.
7. **Pas de test de l'interface** : les 159 tests portent sur la machine. Rien ne vérifie la page dans un navigateur (Playwright est disponible dans l'environnement de construction).
8. **Ressources de la machine restantes** :
   - jetons BASIC libres : `$E9` à `$FE` → **22 mots** encore possibles ;
   - registres libres : **49** (`$FE0B-0E`, `$FE19-1F`, `$FE24-2F`, `$FE38-3F`, `$FE47`, `$FE4C-4F`, `$FE5B-5F`, `$FEDD-DF`, `$FEEE-EF`, `$FEFC-FE`) ; `$FEB1-$FEBF` sont réservés au son ;
   - ROM libre : **≈ 3,1 Ko** (`$E237-$E2FF` 201 o, `$E800-$E9FF` 512 o, `$F2C6-$F7FF` 1 338 o, `$F9F2-$FDFF` 1 038 o).
   Le studio ne doit donc **pas** être écrit en 65C02 : la ROM n'a pas la place.

---

## 4. Possibilités d'intégration

| Besoin du studio | Point d'appui existant | Travail nécessaire |
|---|---|---|
| Moteur de scènes indépendant de l'UI | `Machine` tourne sans navigateur ; `surImage` donne un point de synchronisation exact à chaque image | un module `scenes.js` qui pilote la machine depuis le crochet de fin d'image |
| Horloge centrale | `m.images` (images machine) et `cpu.cycles` sont déjà déterministes | en faire la seule référence du séquenceur ; temps UI séparé |
| Sprites | `BLIT` (transparence, miroirs, source XRAM ou VRAM, pas de ligne libre) | format de feuille de sprites en XRAM + génération de `BLIT` |
| Palettes | `PALETTE`, `RAMP`, `ROTATE`, `FADE`, palettes de 768 o en XRAM | format palette = exactement ces 768 octets |
| Images | `images.js` + emplacements de 64 768 o + `SHOW` | ajouter gamma, contraste, palette imposée, réglages enregistrés |
| Son | 8 voix + échantillons, registres documentés | journal horodaté des écritures + rendu par le temps machine ; le tracker écrit dans ces mêmes registres |
| Polices | `TEXT` et le circuit console | police en XRAM désignée par un registre libre ; table de chasses pour le proportionnel |
| Débogueur | `cpu.step()`, moniteur, désassembleur, compteur de cycles | crochet facultatif dans `run()` ; compteurs par circuit |
| Export | publication autonome, format `.r65` | lecteur sans studio + projet embarqué |

---

## 5. Risques de régression

| Risque | Gravité | Parade |
|---|---|---|
| Changer la ROM casse les états `.r65` existants (signature) et les programmes qui font `SYS` dans la ROM | forte | ne toucher la ROM que pour ajouter, jamais déplacer ; garder les tables de sauts |
| Ajouter des jetons BASIC change le sens d'un nom de variable qui commençait par ce mot (`LIST` d'anciens programmes) | moyenne | n'ajouter de mots que s'ils sont indispensables ; le studio passe plutôt par les registres |
| Un crochet de débogage dans `cpu.run()` ralentit toute la machine | forte | deux boucles : `run()` inchangée, `runDebug()` séparée, choisie seulement quand le débogueur est ouvert |
| Le son cadencé par la machine change le rendu des programmes existants | moyenne | même modèle de voix, mêmes registres ; seul le moment de prise en compte devient exact. Tests d'énergie et de fréquence existants à conserver |
| Grossissement de la page et de chaque œuvre publiée | moyenne | séparer lecteur et studio à la construction |
| Changement du format `.r65` | moyenne | passer en `version: 2` en continuant à lire la version 1 |
| Passage de localStorage à IndexedDB : perte des fichiers des utilisateurs | moyenne | migration automatique, sans effacer les anciennes clés |

---

## 6. Contraintes de performance (mesurées)

| Mesure (Node 22, un cœur) | Résultat |
|---|---|
| BASIC en boucle, 1 s de temps machine | 42 ms → **24 × le temps réel** (≈ 4 % d'un cœur à vitesse normale) |
| Exemples les plus lourds (`dessin`, `sprites`, `primitives`, `police`) | 20 à 27 × le temps réel |
| Image affichée + conversion palette → RVBA | 0,04 ms |
| Composition d'un `WIPE` (pire effet) | 0,48 ms par image |
| Son, 8 voix, 2 048 échantillons | 0,13 ms (budget 43 ms) |
| Sauver / reprendre l'état (2,3 Mo brut) | 1,5 ms / 0,8 ms |

Conséquences :

- La marge est large : **un studio en JavaScript autour de la machine est réaliste** sans toucher à la vitesse d'exécution. Le poste critique reste l'interprète 65C02 ; il ne doit recevoir **aucune** instrumentation permanente.
- Les ateliers ne doivent jamais dessiner à chaque image machine (50 Hz) ce qui ne change pas : rafraîchir les panneaux à la demande, au plus à la fréquence de l'écran.
- Le profiler doit compter par blocs (par image, par circuit) et non par instruction, sauf en mode trace explicitement demandé.

---

## 7. Modifications nécessaires avant les ateliers

1. **Découper `ui.js`** en modules (affichage, entrées, son, fichiers, panneaux) sans changer le comportement. Préalable à tout ajout.
2. **Bus d'événements et registre de ressources** communs (notification des modifications, dépendances).
3. **Stockage IndexedDB** pour les projets, avec export/import d'une archive `.zip` qui reprend l'arborescence du projet (lisible sans REBOOT 65).
4. **Son cadencé par la machine** : chaque écriture dans `$FE60-$FEB0` est horodatée en cycles ; le générateur rejoue ce journal ; bruit pseudo-aléatoire à graine. Gain : synchronisation exacte, son reproductible, rendu audio et vidéo **hors temps réel** possibles. `AudioWorklet` à la place de `ScriptProcessorNode`.
5. **Construction en deux sorties** : `index.html` (machine + studio) et un **lecteur** (machine + moteur de scènes, sans éditeurs) utilisé par la publication.
6. **Boucle de débogage séparée** dans le processeur (`runDebug`), sans effet sur `run()`.

Les points 2, 3, 5 sont la matière même de la phase 1 ; 1, 4 et 6 en sont les fondations techniques.

---

## 8. Architecture cible proposée

```
┌──────────────────────────── index.html (studio) ───────────────────────────┐
│  Interface principale : écran REBOOT 65 + barre d'ateliers + panneaux       │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐   │
│  │ Projets  │ │ Séquence │ │Débogueur │ │ Ateliers │ │ Export / publier │   │
│  └────┬─────┘ └────┬─────┘ └────┬─────┘ └────┬─────┘ └────────┬─────────┘   │
│       └────────────┴───── bus d'événements ──┴────────────────┘             │
│                  Ressources (identifiants, versions, dépendances)            │
│                  Stockage (IndexedDB  ⇄  archive .zip)                        │
├──────────────────────────── lecteur (aussi dans l'œuvre publiée) ───────────┤
│  Moteur de scènes  ←  horloge centrale = images machine (50 Hz) + cycles     │
│  Son cadencé par la machine (journal horodaté → AudioWorklet / hors ligne)   │
│  Machine REBOOT 65 : 65C02, mémoires, circuits, ROM (inchangés)               │
└─────────────────────────────────────────────────────────────────────────────┘
```

Principes :

- **La machine reste le maître du temps.** Le temps d'une œuvre se compte en images machine (1/50 s) ; le séquenceur, les animations, la musique et les transitions s'y accrochent. Le temps de l'interface (lecture, pause, curseur de timeline) ne fait que commander la machine.
- **Le moteur de scènes est un « coprocesseur » JavaScript** qui agit à chaque fin d'image par les mêmes registres que le BASIC (`BLIT`, `TEXT`, palette, son, `WIPE`…). Il ne dépend pas de la page : il tourne dans Node, donc il se teste comme la machine, et il est reproductible.
- **Les programmes BASIC et assembleur gardent leur place** : une scène peut charger un programme, le lancer, lui passer des valeurs en mémoire et attendre qu'il signale sa fin (une adresse convenue de la page 3).
- **Les ressources sont des fichiers ouverts** (JSON lisible + binaires bruts dans les formats déjà natifs de la machine : 768 o de palette, 64 768 o d'image, octets non signés pour le son).
- **Pas de nouvelle palette, pas de moteur sonore parallèle** : tout passe par la palette de 256 couleurs et les 8 voix existantes.

Format de projet (proposition de départ) :

```
MON-ŒUVRE/
  project.json        format « reboot65-projet », version 1 : métadonnées,
                      liste des ressources {id, type, nom, version, chemin,
                      dépendances, métadonnées}, scènes, réglages
  scenes/  graphics/  sprites/  animations/  fonts/  palettes/
  audio/   texts/     programs/ exports/
```

Identifiants stables générés une fois (`res-xxxxxxxx`), jamais déduits du nom : renommer ne casse rien. Chaque format aura sa fiche dans `doc/formats/`.

---

## Plan proposé pour la phase 1

Chaque étape est livrée comme une version complète (archive entière), avec ses tests ; les 159 tests actuels doivent rester verts à chaque fois.

| Étape | Contenu | Visible pour l'utilisateur |
|---|---|---|
| 1a | Découpage de `ui.js`, bus d'événements, construction studio / lecteur | rien ne change (régression nulle vérifiée) |
| 1b | Format de projet, ressources, stockage IndexedDB + `.zip`, **Project Manager** | panneau Projets : créer, ouvrir, enregistrer, dupliquer, versions, ressources manquantes |
| 1c | Horloge centrale, son cadencé par la machine, **moteur de scènes** (sans interface, testé dans Node) | les exemples sonnent exactement en mesure ; export WAV hors temps réel |
| 1d | **Demo Sequencer** : scènes, timeline à pistes, lecture/pause/navigation, réglage numérique, transitions | composer et rejouer une œuvre ; publication d'une œuvre à scènes |
| 1e | **Debugger & Profiler** : points d'arrêt, pas à pas, historique, IRQ, compteurs par circuit, VRAM/XRAM, événements tardifs | panneau Débogueur |
