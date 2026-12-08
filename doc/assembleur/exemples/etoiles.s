; Champ d'étoiles : jusqu'à 64 étoiles défilent à trois vitesses.
; Le BASIC donne le nombre d'étoiles par POKE 179,n puis lance SYS.
; Échap pour arrêter.
VADR    = $FE32         ; adresse en mémoire vidéo (3 octets)
VDON    = $FE35         ; donnée en mémoire vidéo
HASARD  = $FE07         ; un octet au hasard à chaque lecture
STOP    = $FE22         ; 1 si Échap a été pressée
IMAGE   = $0301         ; compteur d'images (50 par seconde)
NB      = $B3           ; nombre d'étoiles (donné par le BASIC)
I       = $B4           ; étoile en cours
ADR     = $B5           ; adresse calculée (2 octets)
MAX     = 64
        * = $8000
        LDA NB          ; 1 à 64 étoiles, sinon 64
        BEQ TROP
        CMP #MAX+1
        BCC NBOK
TROP:   LDA #MAX
        STA NB
NBOK:   LDA #0          ; tout en page 0
        STA VADR+2
        LDX #0          ; placer les étoiles au hasard
INIT:   STX I
        JSR NOUVELLE    ; une rangée au hasard
        LDX I
        LDA HASARD      ; x au hasard, de 0 à 255
        STA XL,X
        LDA #0
        STA XH,X
        LDA HASARD      ; vitesse 1, 2 ou 3
        AND #3
        BNE VOK
        LDA #1
VOK:    STA VIT,X
        TAY
        LDA TEINTES,Y   ; plus rapide = plus claire
        STA COUL,X
        INX
        CPX NB
        BNE INIT

BOUCLE: LDA IMAGE       ; attendre l'image suivante
ATT:    CMP IMAGE
        BEQ ATT
        LDX #0
ETOILE: STX I
        JSR ADRESSE     ; effacer l'étoile à son ancienne place
        LDA #0
        STA VDON
        LDX I
        CLC             ; x = x + vitesse (16 bits)
        LDA XL,X
        ADC VIT,X
        STA XL,X
        LDA XH,X
        ADC #0
        STA XH,X
        BEQ DEDANS      ; x < 256 : toujours dans l'écran
        LDA XL,X        ; x >= 256 : sortie si x >= 320
        CMP #<320
        BCC DEDANS
        LDA #0          ; repartir à gauche, sur une autre rangée
        STA XL,X
        STA XH,X
        JSR NOUVELLE
DEDANS: JSR ADRESSE     ; la dessiner à sa nouvelle place
        LDX I
        LDA COUL,X
        STA VDON
        INX
        CPX NB
        BNE ETOILE
        LDA STOP        ; Échap ?
        BEQ BOUCLE
        RTS

; ADRESSE : VADR = rangée + x de l'étoile I
ADRESSE: LDX I
        CLC
        LDA RL,X
        ADC XL,X
        STA VADR
        LDA RH,X
        ADC XH,X
        STA VADR+1
        RTS

; NOUVELLE : rangée au hasard (0 à 199) pour l'étoile I,
; rangée × 320 = rangée × 256 + rangée × 64
NOUVELLE: LDA HASARD
        CMP #200
        BCS NOUVELLE    ; 200 ou plus : on retire
        LDX I
        STA RH,X        ; × 256 : la rangée va dans l'octet haut
        LDA #0
        STA ADR+1
        LDA RH,X        ; × 64 : six décalages vers la gauche
        ASL A
        ROL ADR+1
        ASL A
        ROL ADR+1
        ASL A
        ROL ADR+1
        ASL A
        ROL ADR+1
        ASL A
        ROL ADR+1
        ASL A
        ROL ADR+1
        STA RL,X        ; octet bas : celui de rangée × 64
        CLC
        LDA RH,X
        ADC ADR+1
        STA RH,X        ; octet haut : rangée + octet haut de rangée × 64
        RTS

TEINTES: .byte 0, 11, 12, 1     ; vitesses 1, 2, 3 : gris foncé, gris, blanc
XL:     .res MAX        ; x, octet bas
XH:     .res MAX        ; x, octet haut
RL:     .res MAX        ; rangée × 320, octet bas
RH:     .res MAX        ; rangée × 320, octet haut
VIT:    .res MAX        ; vitesse
COUL:   .res MAX        ; couleur
