; Remplir l'écran de rouge avec le circuit de copie,
; puis tracer une ligne blanche par la fenêtre $A000.
DMADST  = $FE50         ; destination (3 octets)
DMALEN  = $FE56         ; longueur (3 octets)
DMAVAL  = $FE59         ; valeur de remplissage
DMACMD  = $FE5A         ; commande
TRANCHE = $FE01         ; tranche de mémoire vidéo visible en $A000
        * = $8000
        LDA #0          ; destination : adresse 0 (page 0, pixel 0,0)
        STA DMADST
        STA DMADST+1
        STA DMADST+2
        LDA #<64000     ; longueur : 64 000 octets = $00FA00
        STA DMALEN
        LDA #>64000
        STA DMALEN+1
        LDA #0
        STA DMALEN+2
        LDA #2          ; couleur 2 : rouge
        STA DMAVAL
        LDA #1          ; commande 1 : remplir la mémoire vidéo
        STA DMACMD      ; c'est fait : 64 000 cycles, 8 ms
; La rangée 100 commence à 100 × 320 = 32 000 = $7D00.
; $7D00 = tranche 3 ($6000) + $1D00 : on montre la tranche 3,
; la rangée est alors en $A000 + $1D00 = $BD00.
        LDA #3
        STA TRANCHE
        LDA #1          ; couleur 1 : blanc
        LDX #0
LIGNE1: STA $BD00,X     ; pixels 0 à 255
        INX
        BNE LIGNE1
LIGNE2: STA $BE00,X     ; pixels 256 à 319
        INX
        CPX #64
        BNE LIGNE2
        RTS
