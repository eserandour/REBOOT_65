; Les chiffres de 0 à 9 : une boucle avec le registre X
CHROUT  = $FFD2
        * = $8000
        LDX #'0'        ; X = code du caractère « 0 » (48)
SUITE:  TXA             ; A = X
        JSR CHROUT      ; écrire le caractère
        INX             ; X = X + 1
        CPX #'9'+1      ; a-t-on dépassé « 9 » ?
        BNE SUITE       ; non : on recommence
        LDA #13         ; retour à la ligne
        JSR CHROUT
        RTS
