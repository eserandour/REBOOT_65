CHROUT  = $FFD2
        * = $8000
        LDX #'A'
SUITE:  TXA
        JSR CHROUT
        INX
        CPX #'Z'+1
        BNE SUITE
        LDA #13
        JMP CHROUT
