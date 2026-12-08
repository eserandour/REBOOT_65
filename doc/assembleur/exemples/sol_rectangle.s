GBOX    = $FFA6
GCOUL   = $0314
GPLEIN  = $0315
GX1     = $0316
GY1     = $0318
GX2     = $031A
GY2     = $031C
        * = $8000
        LDA #100        ; (100,50) - (219,149)
        STA GX1
        LDA #50
        STA GY1
        LDA #219
        STA GX2
        LDA #149
        STA GY2
        LDA #0
        STA GX1+1
        STA GY1+1
        STA GX2+1
        STA GY2+1
        LDA #7          ; jaune
        STA GCOUL
        LDA #1          ; plein
        STA GPLEIN
        JMP GBOX
