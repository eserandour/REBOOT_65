; Des rayons, un disque et un cadre, avec les routines graphiques du KERNAL
GLINE   = $FFA3
GBOX    = $FFA6
GCERCLE = $FFA9
GCOUL   = $0314         ; couleur
GPLEIN  = $0315         ; 0 contour, 1 plein
GX1     = $0316         ; segment, rectangle : x1, y1, x2, y2
GY1     = $0318         ; (16 bits chacun, octet bas d'abord)
GX2     = $031A
GY2     = $031C
GCX     = $0328         ; cercle : centre et rayon
GCY     = $032A
GR      = $032C
CHROUT  = $FFD2
FOND    = $FE14         ; couleur du fond du texte
        * = $8000
        LDA #0          ; fond noir...
        STA FOND
        LDA #147        ; ...puis effacer l'écran
        JSR CHROUT
        LDA #0          ; x2 = 0 (16 bits)
        STA GX2
        STA GX2+1
        LDA #32         ; première couleur
        STA GCOUL
        LDA #160        ; départ des rayons : le centre (160,100)
        STA GX1
        LDA #100
        STA GY1
        LDA #0
        STA GX1+1
        STA GY1+1
        STA GY2+1
RAYON:  LDA #0          ; vers le haut de l'écran (y = 0)
        STA GY2
        JSR GLINE       ; GLINE ne change pas ses paramètres
        LDA #199        ; vers le bas de l'écran (y = 199)
        STA GY2
        JSR GLINE
        CLC             ; couleur suivante : 5 plus loin dans le cube
        LDA GCOUL
        ADC #5
        STA GCOUL
        CLC             ; x2 = x2 + 8, sur 16 bits
        LDA GX2
        ADC #8
        STA GX2
        LDA GX2+1
        ADC #0
        STA GX2+1
        CMP #>320       ; x2 < 320 ? (octet haut puis octet bas)
        BCC RAYON
        LDA GX2
        CMP #<320
        BCC RAYON
        LDA #160        ; un disque blanc au centre
        STA GCX
        LDA #100
        STA GCY
        LDA #30
        STA GR
        LDA #0
        STA GCX+1
        STA GCY+1
        STA GR+1
        LDA #1
        STA GCOUL
        STA GPLEIN      ; 1 : plein
        JSR GCERCLE
        LDA #0          ; un cadre jaune autour de l'écran
        STA GPLEIN
        STA GX1
        STA GX1+1
        STA GY1
        STA GY1+1
        STA GY2+1
        LDA #<319
        STA GX2
        LDA #>319
        STA GX2+1
        LDA #199
        STA GY2
        LDA #7
        STA GCOUL
        JMP GBOX
