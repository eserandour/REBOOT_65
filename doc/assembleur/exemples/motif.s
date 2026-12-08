; Un motif de 64 000 pixels écrit directement dans la mémoire vidéo,
; une palette en dégradé, puis les couleurs qui tournent à chaque image.
; Échap pour arrêter.
VADR    = $FE32         ; adresse en mémoire vidéo (3 octets)
VDON    = $FE35         ; donnée : l'adresse avance toute seule
PALNUM  = $FE36         ; numéro de couleur de la palette
PALDON  = $FE37         ; rouge, vert, bleu, couleur suivante...
DMADST  = $FE50         ; circuit de copie : destination (3 octets)
DMASRC  = $FE53         ; source (3 octets)
DMALEN  = $FE56         ; longueur (3 octets)
DMACMD  = $FE5A         ; commande
STOP    = $FE22         ; 1 si Échap a été pressée
IMAGE   = $0301         ; compteur d'images (50 par seconde)
LIGNE   = $B0           ; y de la ligne en cours
T       = $B1
        * = $8000
; 1. La palette : couleurs 128 à 255 en dégradé aller-retour
        LDA #128
        STA PALNUM
        LDX #0
PAL:    TXA             ; t = 4 × X à l'aller, 4 × (127 - X) au retour
        CMP #64
        BCC PAL1
        EOR #127        ; 127 - X (pour X de 64 à 127)
PAL1:   ASL A
        ASL A
        STA T
        STA PALDON      ; rouge = t
        LSR A
        STA PALDON      ; vert = t / 2
        LDA #255
        SEC
        SBC T
        STA PALDON      ; bleu = 255 - t
        INX
        BPL PAL         ; jusqu'à X = 128
; 2. Le motif : couleur = 128 + ((x XOR y) AND 127)
        LDA #0          ; adresse 0 : début de la page 0
        STA VADR
        STA VADR+1
        STA VADR+2
        STA LIGNE
RANG:   LDX #0          ; les 256 premiers pixels de la rangée
P1:     TXA
        EOR LIGNE
        ORA #128
        STA VDON
        INX
        BNE P1
P2:     TXA             ; les 64 derniers (x = 256 à 319)
        EOR LIGNE
        ORA #128
        STA VDON
        INX
        CPX #64
        BNE P2
        INC LIGNE
        LDA LIGNE
        CMP #200
        BNE RANG
; 3. L'animation : faire tourner les couleurs 128 à 255 à chaque image
        LDA #0
        STA DMADST+1
        STA DMADST+2
        STA DMASRC+1
        STA DMASRC+2
        STA DMALEN+1
        STA DMALEN+2
ANIM:   LDA IMAGE       ; attendre l'image suivante
ATT:    CMP IMAGE
        BEQ ATT
        LDA #128        ; première couleur
        STA DMADST
        LDA #255        ; dernière couleur
        STA DMASRC
        LDA #1          ; un cran
        STA DMALEN
        LDA #8          ; commande 8 : faire tourner la palette
        STA DMACMD
        LDA STOP        ; Échap ?
        BEQ ANIM
        RTS
