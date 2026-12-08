; Attendre des touches et écrire leur code ; la touche Q arrête.
CHROUT  = $FFD2
GETIN   = $FFE4
        * = $8000
ATTEND: JSR GETIN       ; A = touche suivante, 0 s'il n'y en a pas
        BEQ ATTEND      ; aucune touche : on attend encore
        CMP #'q'        ; « q » ou « Q » : fin
        BEQ FIN
        CMP #'Q'
        BEQ FIN
        STA DERNIER     ; garder le code
        JSR CHROUT      ; écrire la touche...
        LDA #'='
        JSR CHROUT
        JSR DECIMAL     ; ...puis son code
        LDA #13
        JSR CHROUT
        JMP ATTEND
FIN:    RTS

; DECIMAL : écrit en décimal (3 chiffres) le code gardé dans DERNIER
DECIMAL: LDA DERNIER
        LDX #'0'-1      ; centaines
DEC1:   INX
        SEC
        SBC #100
        BCS DEC1
        ADC #100        ; on a retiré 100 de trop
        PHA
        TXA
        JSR CHROUT
        PLA
        LDX #'0'-1      ; dizaines
DEC2:   INX
        SEC
        SBC #10
        BCS DEC2
        ADC #10
        PHA
        TXA
        JSR CHROUT
        PLA
        ORA #'0'        ; unités
        JMP CHROUT
DERNIER: .byte 0
