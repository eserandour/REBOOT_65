; Un message en jaune, au milieu de l'écran
CHROUT  = $FFD2
COLONNE = $FE11         ; colonne du curseur (0-39)
RANGEE  = $FE12         ; rangée du curseur (0-19)
ENCRE   = $FE13         ; couleur de l'encre (0-255)
        * = $8000
        LDA #147        ; code 147 : effacer l'écran
        JSR CHROUT
        LDA #7          ; 7 = jaune
        STA ENCRE
        LDA #13         ; colonne 13
        STA COLONNE
        LDA #9          ; rangée 9
        STA RANGEE
        LDX #0
BOUCLE: LDA TEXTE,X
        BEQ FIN
        JSR CHROUT
        INX
        BNE BOUCLE
FIN:    LDA #14         ; on remet l'encre bleu clair
        STA ENCRE
        RTS
TEXTE:  .text "ÉCRIT EN JAUNE"
        .byte 0
