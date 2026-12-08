; Un sous-programme ECRIRE qui affiche n'importe quel texte.
; Avant l'appel : A = octet bas de l'adresse du texte, Y = octet haut.
CHROUT  = $FFD2
PTR     = $B0           ; pointeur en page zéro ($B0 et $B1)
        * = $8000
        LDA #<LIGNE1    ; octet bas de l'adresse de LIGNE1
        LDY #>LIGNE1    ; octet haut
        JSR ECRIRE
        LDA #<LIGNE2
        LDY #>LIGNE2
        JSR ECRIRE
        RTS

ECRIRE: STA PTR         ; ranger l'adresse dans le pointeur
        STY PTR+1
        LDY #0
ECR1:   LDA (PTR),Y     ; lire le caractère n° Y du texte
        BEQ ECR2        ; 0 : fin du texte
        JSR CHROUT
        INY
        BNE ECR1
ECR2:   RTS

LIGNE1: .text "Première ligne,"
        .byte 13, 0
LIGNE2: .text "deuxième ligne."
        .byte 13, 0
