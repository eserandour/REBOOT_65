CHROUT  = $FFD2
        * = $8000
        SEC             ; pas d'emprunt au départ
        LDA N1
        SBC N2
        STA DIFF
        LDA N1+1
        SBC N2+1
        STA DIFF+1
        LDA DIFF+1
        JSR HEXA
        LDA DIFF
        JSR HEXA
        LDA #13
        JMP CHROUT
HEXA:   PHA
        LSR A
        LSR A
        LSR A
        LSR A
        TAX
        LDA CHIFFRES,X
        JSR CHROUT
        PLA
        AND #%00001111
        TAX
        LDA CHIFFRES,X
        JMP CHROUT
CHIFFRES: .text "0123456789ABCDEF"
N1:     .word $1715
N2:     .word $0425
DIFF:   .word 0
