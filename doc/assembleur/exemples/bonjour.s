; Écrire un message avec CHROUT ($FFD2), comme sur le C64.
CHROUT  = $FFD2
        * = $8000
        LDX #0
BOUCLE: LDA MESSAGE,X
        BEQ FIN
        JSR CHROUT
        INX
        BNE BOUCLE
FIN:    RTS
MESSAGE: .text "Bonjour de l'assembleur ! Ça marche."
        .byte 13, 0
