CHROUT  = $FFD2
        * = $8000
        LDX #FIN-TEXTE  ; X = nombre de caractères
ENV:    LDA TEXTE-1,X   ; du dernier au premier
        JSR CHROUT
        DEX
        BNE ENV
        LDA #13
        JMP CHROUT
TEXTE:  .text "ÉLÈVE ATTENTIF"
FIN:
