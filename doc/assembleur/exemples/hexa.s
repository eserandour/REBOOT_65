; Additionner deux nombres de 16 bits et écrire le résultat en hexadécimal
CHROUT  = $FFD2
        * = $8000
        CLC             ; pas de retenue au départ
        LDA N1          ; octets bas
        ADC N2
        STA SOMME
        LDA N1+1        ; octets hauts, avec la retenue
        ADC N2+1
        STA SOMME+1
        LDA #'$'
        JSR CHROUT
        LDA SOMME+1     ; d'abord l'octet haut
        JSR HEXA
        LDA SOMME       ; puis l'octet bas
        JSR HEXA
        LDA #13
        JMP CHROUT      ; JMP au lieu de JSR + RTS

; HEXA : écrit l'octet A en deux chiffres hexadécimaux
HEXA:   PHA             ; garder A sur la pile
        LSR A           ; les 4 bits du haut descendent
        LSR A
        LSR A
        LSR A
        TAX
        LDA CHIFFRES,X
        JSR CHROUT
        PLA             ; reprendre A
        AND #%00001111  ; garder les 4 bits du bas
        TAX
        LDA CHIFFRES,X
        JMP CHROUT

CHIFFRES: .text "0123456789ABCDEF"
N1:     .word $12F0     ; 4848
N2:     .word $0425     ; 1061
SOMME:  .word 0
